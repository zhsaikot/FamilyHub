import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, Pill, Calendar, FileText } from 'lucide-react';
import { FamilyMember } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';
import { FAMILYHUB_MOTION } from '../motion/presets';

interface MedicalVaultViewProps {
  members: FamilyMember[];
}

export const MedicalVaultView: React.FC<MedicalVaultViewProps> = ({ members }) => {
  const [selectedId, setSelectedId] = useState(members[2]?.id || members[0]?.id || '1');
  const [tab, setTab] = useState<'meds' | 'checkups' | 'reports'>('meds');

  const member = members.find((m) => m.id === selectedId) || members[0];

  if (!member) return null;

  return (
    <div className="space-y-4">
      <div className="flex gap-3.5 overflow-x-auto pb-1">
        {members.map((m) => {
          const active = m.id === member.id;
          return (
            <button
              key={m.id}
              onClick={() => setSelectedId(m.id)}
              className={`flex flex-col items-center gap-1.5 shrink-0 cursor-pointer transition-opacity ${
                active ? 'opacity-100' : 'opacity-60 hover:opacity-90'
              }`}
            >
              <PortraitAvatar
                memberKey={m.key}
                photoUrl={m.photoUrl}
                size={48}
                ringColor={active ? '#0F5132' : '#CBD5E1'}
              />
              <span
                className={`text-[11px] font-semibold ${
                  active ? 'text-[#0F5132] dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {m.name.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-[22px] bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 p-4 emerald-card-shadow">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wide text-rose-600 dark:text-rose-400 uppercase">
            Emergency Card · {member.name}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-xs font-bold">
            {member.bloodGroup}
          </span>
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-200 mt-2">
          Allergies: <strong>{member.allergies || 'None'}</strong>
        </p>
        <motion.a
          whileTap={FAMILYHUB_MOTION.pressTap}
          href={`tel:${member.phone}`}
          className="mt-3 w-full py-2.5 rounded-xl bg-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm"
        >
          <Phone className="w-3.5 h-3.5" />
          Call {member.doctor || 'Family Doctor'}
        </motion.a>
      </div>

      <div className="flex gap-2">
        {[
          { id: 'meds', label: 'Daily Meds', icon: Pill },
          { id: 'checkups', label: 'Checkups', icon: Calendar },
          { id: 'reports', label: 'Reports', icon: FileText },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'meds' | 'checkups' | 'reports')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-all ${
                active
                  ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                  : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'meds' && (
        <div className="space-y-2.5">
          {[
            { name: 'Amlodipine 5mg', note: 'After Breakfast', time: '08:30 AM' },
            { name: 'Atorvastatin 10mg', note: 'Before Sleep', time: '10:30 PM' },
            { name: 'Metformin 500mg', note: 'After Dinner', time: '09:00 PM' },
          ].map((med) => (
            <div
              key={med.name}
              className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3.5 flex items-center justify-between emerald-card-shadow"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{med.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{med.note}</div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-400 text-xs font-semibold">
                {med.time}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'checkups' && (
        <div className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 emerald-card-shadow">
          <div className="text-sm font-bold text-slate-900 dark:text-white">Cardiology Follow-up · Square Hospital</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tomorrow, 6:30 PM · Dr. Kamal Uddin</div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="grid grid-cols-2 gap-3">
          {[
            { type: 'PDF', title: 'Lipid Profile.pdf', date: 'Nov 28, 2026' },
            { type: 'IMG', title: 'ECG_Report.jpg', date: 'Nov 14, 2026' },
          ].map((r) => (
            <div
              key={r.title}
              className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3.5 emerald-card-shadow"
            >
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-400">
                {r.type}
              </span>
              <div className="text-xs font-bold text-slate-900 dark:text-white mt-2">{r.title}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{r.date}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
