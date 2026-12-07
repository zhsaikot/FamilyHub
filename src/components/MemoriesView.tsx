import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Sparkles, MapPin, Plus } from 'lucide-react';
import { MemoryItem } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';
import { FAMILYHUB_MOTION } from '../motion/presets';

interface MemoriesViewProps {
  memories: MemoryItem[];
  lang: 'en' | 'bn';
  onAddMemory: () => void;
}

export const MemoriesView: React.FC<MemoriesViewProps> = ({ memories, lang, onAddMemory }) => {
  const [filter, setFilter] = useState<'All' | 'Eid 2026' | 'Birthdays' | 'Trips'>('All');
  const tags: Array<'All' | 'Eid 2026' | 'Birthdays' | 'Trips'> = ['All', 'Eid 2026', 'Birthdays', 'Trips'];

  const filtered = filter === 'All' ? memories : memories.filter((m) => m.tag === filter);
  const featured = filtered.find((m) => m.featured) || filtered[0];
  const rest = filtered.filter((m) => m.id !== featured?.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tags.map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                filter === t
                  ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                  : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
              }`}
            >
              {t === 'All' ? (lang === 'en' ? 'All Moments' : 'সব মুহূর্ত') : t}
            </button>
          ))}
        </div>
        <motion.button
          whileTap={FAMILYHUB_MOTION.pressTap}
          onClick={onAddMemory}
          className="shrink-0 ml-2 px-3 py-1.5 rounded-full bg-[#2ECC71] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </motion.button>
      </div>

      {featured && (
        <motion.div
          whileTap={FAMILYHUB_MOTION.pressTap}
          className="rounded-[22px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3 emerald-card-shadow"
        >
          <div className="h-40 rounded-2xl bg-gradient-to-br from-[#0F5132] via-[#146C43] to-[#2ECC71] p-4 flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-[#F59E0B] text-white text-[10px] font-bold tracking-wide">
                MILESTONE
              </span>
              <PortraitAvatar memberKey={featured.memberKey} size={34} ringColor="#F59E0B" />
            </div>
            <div className="flex items-center justify-center opacity-30">
              <Camera className="w-12 h-12 text-white" />
            </div>
            <div className="text-emerald-50 text-[11px] font-medium flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {featured.location} · {featured.photosCount} Photos
            </div>
          </div>
          <div className="px-1 pt-3 pb-1">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {lang === 'en' ? featured.title : featured.bnTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{featured.date}</p>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {rest.map((item) => (
          <motion.div
            key={item.id}
            whileTap={FAMILYHUB_MOTION.pressTap}
            className="rounded-[20px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-2.5 emerald-card-shadow"
          >
            <div
              className="h-24 rounded-xl flex items-center justify-center relative"
              style={{ backgroundColor: `${item.accent}22` }}
            >
              <Camera className="w-7 h-7" style={{ color: item.accent }} />
              <div className="absolute right-2 bottom-2">
                <PortraitAvatar memberKey={item.memberKey} size={26} ringColor={item.accent} />
              </div>
            </div>
            <div className="pt-2.5 px-1">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white truncate">
                {lang === 'en' ? item.title : item.bnTitle}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {item.photosCount} Photos
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="rounded-[20px] bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-4">
        <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#0F5132] dark:text-emerald-400">
          <Sparkles className="w-3.5 h-3.5" /> ON THIS DAY · 2 YEARS AGO
        </div>
        <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white mt-1.5">
          {lang === 'en' ? 'Moved into our Mirpur-10 Home' : 'মিরপুর-১০ এর নতুন বাসায় ওঠার দিন'}
        </h4>
        <p className="text-xs text-[#0F5132] dark:text-emerald-300 mt-0.5">Dec 7, 2024 · Rahman Household</p>
      </div>
    </div>
  );
};
