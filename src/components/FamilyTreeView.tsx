import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, Phone, HeartPulse, MapPin, X, Pencil } from 'lucide-react';
import { FamilyMember, Transaction, calculateAge, formatBDT, getMemberFinanceStats } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';
import { FAMILYHUB_MOTION } from '../motion/presets';

interface FamilyTreeViewProps {
  members: FamilyMember[];
  transactions: Transaction[];
  onOpenMedical: () => void;
  onEditMember: (member: FamilyMember) => void;
}

export const FamilyTreeView: React.FC<FamilyTreeViewProps> = ({ members, transactions, onOpenMedical, onEditMember }) => {
  const [scale, setScale] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(members[0]?.id || null);

  const selected = members.find((m) => m.id === selectedId) || null;

  const parents = members.filter((m) => /father|mother/i.test(m.relation));
  const selfNode = members.find((m) => /self/i.test(m.relation)) || members[0];
  const others = members.filter(
    (m) => m.id !== selfNode?.id && !parents.some((p) => p.id === m.id)
  );

  const TreeNode = ({ member, highlight = false }: { member: FamilyMember; highlight?: boolean }) => (
    <motion.button
      whileTap={FAMILYHUB_MOTION.pressTap}
      onClick={() => setSelectedId(member.id)}
      className={`flex flex-col items-center p-2.5 rounded-2xl border transition-all cursor-pointer min-w-[116px] ${
        highlight
          ? 'bg-[#0F5132] dark:bg-emerald-500/20 border-[#0F5132] dark:border-emerald-400 text-white shadow-lg shadow-emerald-900/20'
          : 'bg-white dark:bg-[#0F1629] border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 emerald-card-shadow'
      }`}
    >
      <div className="-mt-6 mb-1.5 bg-white dark:bg-[#05070E] rounded-full p-0.5">
        <PortraitAvatar memberKey={member.key} photoUrl={member.photoUrl} size={38} ringColor={member.ringColor} />
      </div>
      <span className="font-display text-xs font-bold leading-tight">{member.name}</span>
      <span className={`text-[10px] mt-0.5 ${highlight ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
        {member.relation} · {calculateAge(member.birthday)}y
      </span>
    </motion.button>
  );

  return (
    <div className="relative">
      <div
        className="relative min-h-[430px] rounded-[24px] bg-white dark:bg-[#090D18] border border-slate-200 dark:border-white/10 overflow-hidden emerald-card-shadow"
        style={{
          backgroundImage: 'radial-gradient(rgba(100,116,139,0.22) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <motion.div
          animate={{ scale }}
          transition={FAMILYHUB_MOTION.tactileSpring}
          className="w-full h-full flex flex-col items-center justify-center gap-10 p-6 origin-center"
        >
          {parents.length > 0 && (
            <div className="flex flex-wrap justify-center items-center gap-5 relative z-10">
              {parents.map((p) => (
                <TreeNode key={p.id} member={p} />
              ))}
            </div>
          )}

          {selfNode && (
            <div className="relative z-10">
              <TreeNode member={selfNode} highlight />
            </div>
          )}

          {others.length > 0 && (
            <div className="flex flex-wrap justify-center items-center gap-5 relative z-10">
              {others.map((o) => (
                <TreeNode key={o.id} member={o} />
              ))}
            </div>
          )}
        </motion.div>

        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 360 430" preserveAspectRatio="none">
          <path d="M 115 110 C 115 155, 180 155, 180 195" stroke="#2ECC71" strokeWidth="2" strokeOpacity="0.55" fill="none" />
          <path d="M 245 110 C 245 155, 180 155, 180 195" stroke="#2ECC71" strokeWidth="2" strokeOpacity="0.55" fill="none" />
          <path d="M 180 245 C 180 285, 115 285, 115 320" stroke="#2ECC71" strokeWidth="2" strokeOpacity="0.55" fill="none" />
          <path d="M 180 245 C 180 285, 245 285, 245 320" stroke="#2ECC71" strokeWidth="2" strokeOpacity="0.55" fill="none" />
        </svg>

        <div className="absolute right-3 bottom-3 flex flex-col gap-1.5 z-20">
          <button
            onClick={() => setScale((s) => Math.min(1.35, s + 0.12))}
            className="w-8 h-8 rounded-xl bg-white/90 dark:bg-[#0F1629]/90 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 shadow-sm cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScale((s) => Math.max(0.75, s - 0.12))}
            className="w-8 h-8 rounded-xl bg-white/90 dark:bg-[#0F1629]/90 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 shadow-sm cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScale(1)}
            className="w-8 h-8 rounded-xl bg-white/90 dark:bg-[#0F1629]/90 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 shadow-sm cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={FAMILYHUB_MOTION.bottomSheet}
            className="mt-4 rounded-[24px] bg-white dark:bg-[#111827]/90 border border-slate-200 dark:border-white/10 p-5 emerald-card-shadow"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <PortraitAvatar memberKey={selected.key} photoUrl={selected.photoUrl} size={50} ringColor={selected.ringColor} />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">{selected.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selected.relation} · {calculateAge(selected.birthday)}y · {selected.occupation}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F5132] dark:text-emerald-400" />
                    {selected.location}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  {selected.bloodGroup}
                </span>
                <button
                  onClick={() => onEditMember(selected)}
                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Edit Member"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setSelectedId(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-3.5">
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2">
                <div className="text-[10px] font-semibold text-[#0F5132] dark:text-emerald-400">Income</div>
                <div className="font-display tabular-nums text-sm font-bold text-[#0F5132] dark:text-emerald-300">
                  + {formatBDT(getMemberFinanceStats(selected.id, transactions).income)}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3 py-2">
                <div className="text-[10px] font-semibold text-[#B45309] dark:text-amber-400">Expense</div>
                <div className="font-display tabular-nums text-sm font-bold text-[#B45309] dark:text-amber-300">
                  - {formatBDT(getMemberFinanceStats(selected.id, transactions).expense)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <a
                href={`tel:${selected.phone}`}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <Phone className="w-3.5 h-3.5 text-[#0F5132] dark:text-emerald-400" />
                Call Member
              </a>
              <button
                onClick={onOpenMedical}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#2ECC71] text-white text-xs font-semibold cursor-pointer shadow-sm"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                Medical Vault
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
