import React from 'react';
import { motion } from 'framer-motion';
import { X, Phone, Pencil, HeartPulse, MapPin, Cake, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { FamilyMember, Transaction, calculateAge, formatBDT, getMemberFinanceStats } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';

interface MemberProfileModalProps {
  member: FamilyMember;
  transactions: Transaction[];
  onClose: () => void;
  onEdit: () => void;
  onOpenMedical: () => void;
}

export const MemberProfileModal: React.FC<MemberProfileModalProps> = ({
  member,
  transactions,
  onClose,
  onEdit,
  onOpenMedical,
}) => {
  const { income, expense, tagged, sharedCount } = getMemberFinanceStats(member.id, transactions);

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
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <PortraitAvatar memberKey={member.key} photoUrl={member.photoUrl} size={58} ringColor={member.ringColor} />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-lg font-bold">{member.name}</h3>
                <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  {member.bloodGroup}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {member.relation} · {calculateAge(member.birthday)}y · {member.occupation}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#0F5132] dark:text-emerald-400" />
                  {member.location}
                </span>
                <span className="flex items-center gap-1">
                  <Cake className="w-3 h-3 text-[#F59E0B]" />
                  {member.birthday}
                </span>
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Member Income vs Expense Summary */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/25 p-3.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0F5132] dark:text-emerald-400">
              <ArrowUpRight className="w-3.5 h-3.5" /> Total Income
            </div>
            <div className="font-display tabular-nums text-lg font-bold text-[#0F5132] dark:text-emerald-300 mt-1">
              + {formatBDT(income)}
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/25 p-3.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
              <ArrowDownRight className="w-3.5 h-3.5" /> Total Expense
            </div>
            <div className="font-display tabular-nums text-lg font-bold text-[#B45309] dark:text-amber-300 mt-1">
              - {formatBDT(expense)}
            </div>
          </div>
        </div>

        {/* Tagged Transactions */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Tagged Finance Activity ({tagged.length})
            </div>
            {sharedCount > 0 && (
              <div className="text-[10px] text-slate-400">
                Shared items split evenly
              </div>
            )}
          </div>
          {tagged.length === 0 ? (
            <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] p-3 text-xs text-slate-500 text-center">
              No income or expenses tagged to {member.name.split(' ')[0]} yet.
            </div>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {tagged.map((tx) => (
                <div
                  key={tx.id}
                  className="rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200/70 dark:border-white/5 px-3 py-2 flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{tx.title}</div>
                    <div className="text-[10px] text-slate-500">
                      {tx.category} · {tx.method} · {tx.date}
                      {tx.memberIds.length > 1 ? ` · 1/${tx.memberIds.length} share` : ''}
                    </div>
                  </div>
                  <div
                    className={`font-display tabular-nums text-xs font-bold shrink-0 ml-2 ${
                      tx.type === 'income' ? 'text-[#2ECC71]' : 'text-[#F59E0B]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'} {formatBDT(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={onEdit}
            className="py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
          <a
            href={`tel:${member.phone}`}
            className="py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5 text-[#0F5132] dark:text-emerald-400" /> Call
          </a>
          <button
            type="button"
            onClick={onOpenMedical}
            className="py-2.5 rounded-xl bg-[#2ECC71] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <HeartPulse className="w-3.5 h-3.5" /> Medical
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
