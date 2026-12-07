import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Delete, ScanFace } from 'lucide-react';
import { FAMILYHUB_MOTION } from '../motion/presets';

interface PinLockScreenProps {
  lang: 'en' | 'bn';
  onUnlock: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ lang, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);

  const handleDigit = (d: string) => {
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      if (next === '1207') {
        setTimeout(() => {
          setPin('');
          onUnlock();
        }, 200);
      } else {
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setPin('');
        }, 480);
      }
    }
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'face', '0', 'back'];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.25 }}
      className="min-h-screen flex flex-col bg-[#F6F8F7] dark:bg-[#05070E]"
    >
      {/* Emerald Header */}
      <div className="bg-[#0F5132] dark:bg-[#0B1324] pt-14 pb-20 px-6 text-center relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-[#2ECC71]/20 blur-2xl pointer-events-none" />
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#2ECC71] flex items-center justify-center shadow-lg shadow-emerald-950/30 mb-4">
          <ShieldCheck className="w-8 h-8 text-white" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white tracking-tight">FamilyHub</h1>
        <p className="text-emerald-100/80 text-sm mt-1">
          {lang === 'en' ? 'Private Family Vault · Rahman Household' : 'ব্যক্তিগত পারিবারিক ভল্ট · রহমান পরিবার'}
        </p>
      </div>

      {/* Overlapping Card */}
      <div className="flex-1 -mt-10 rounded-t-[28px] bg-[#F6F8F7] dark:bg-[#05070E] px-5 pt-6 pb-8 flex flex-col items-center justify-between">
        <div className="w-full max-w-sm bg-white dark:bg-[#111827]/75 rounded-[24px] p-6 emerald-card-shadow border border-slate-200/80 dark:border-white/10">
          <p className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
            {lang === 'en' ? 'Enter 4-Digit PIN (Demo: 1207)' : '৪-ডিজিট পিন দিন (ডেমো: 1207)'}
          </p>

          <motion.div
            animate={shake ? { x: [0, -10, 10, -8, 8, -4, 0] } : { x: 0 }}
            transition={FAMILYHUB_MOTION.pinShake}
            className="flex justify-center gap-4 my-6"
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <motion.div
                  key={idx}
                  animate={{ scale: filled ? 1.2 : 1 }}
                  transition={FAMILYHUB_MOTION.tactileSpring}
                  className={`w-3.5 h-3.5 rounded-full border-2 transition-colors ${
                    shake
                      ? 'bg-rose-500 border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.6)]'
                      : filled
                        ? 'bg-[#2ECC71] border-[#2ECC71] shadow-[0_0_12px_rgba(46,204,113,0.5)]'
                        : 'border-slate-300 dark:border-slate-600'
                  }`}
                />
              );
            })}
          </motion.div>

          <div className="grid grid-cols-3 gap-3.5 max-w-[260px] mx-auto">
            {keys.map((k) => {
              if (k === 'face') {
                return (
                  <motion.button
                    key={k}
                    whileTap={FAMILYHUB_MOTION.pressTap}
                    onClick={onUnlock}
                    className="h-16 w-16 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-[#0F5132] dark:text-emerald-400 cursor-pointer"
                    title="Quick Unlock"
                  >
                    <ScanFace className="w-6 h-6" />
                  </motion.button>
                );
              }
              if (k === 'back') {
                return (
                  <motion.button
                    key={k}
                    whileTap={FAMILYHUB_MOTION.pressTap}
                    onClick={() => setPin((p) => p.slice(0, -1))}
                    className="h-16 w-16 mx-auto rounded-full bg-slate-100 dark:bg-slate-800/70 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <Delete className="w-5 h-5" />
                  </motion.button>
                );
              }
              return (
                <motion.button
                  key={k}
                  whileTap={FAMILYHUB_MOTION.pressTap}
                  onClick={() => handleDigit(k)}
                  className="h-16 w-16 mx-auto rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 font-display text-xl font-semibold text-slate-900 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors cursor-pointer"
                >
                  {k}
                </motion.button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-slate-400 mt-4">End-to-End Encrypted · Mirpur-10, Dhaka</p>
      </div>
    </motion.div>
  );
};
