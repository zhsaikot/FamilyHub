import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { HouseholdInfo } from '../data/familyData';

interface HouseholdModalProps {
  household: HouseholdInfo;
  onClose: () => void;
  onSave: (info: HouseholdInfo) => void;
}

export const HouseholdModal: React.FC<HouseholdModalProps> = ({ household, onClose, onSave }) => {
  const [name, setName] = useState(household.name);
  const [location, setLocation] = useState(household.location);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), location: location.trim() || 'Dhaka' });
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
          <h3 className="font-display text-base font-bold">Edit Household Details</h3>
          <button type="button" onClick={onClose} className="cursor-pointer p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-500">Household Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-500">Primary Location</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-[#2ECC71] text-white text-sm font-bold cursor-pointer"
        >
          Save Household Info
        </button>
      </motion.form>
    </motion.div>
  );
};
