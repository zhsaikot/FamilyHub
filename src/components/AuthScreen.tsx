import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { FamilyHubLogo } from './FamilyHubLogo';
import { FAMILYHUB_MOTION } from '../motion/presets';

export const AuthScreen: React.FC = () => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
        if (err) throw err;
        if (!data.session) {
          setMessage('Check your email to confirm your account, then sign in.');
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F7] dark:bg-[#05070E]">
      <div className="bg-[#0F5132] dark:bg-[#0B1324] pt-14 pb-20 px-6 text-center relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-[#2ECC71]/20 blur-2xl pointer-events-none" />
        <div className="mx-auto mb-4 flex justify-center">
          <FamilyHubLogo size={64} className="shadow-lg shadow-emerald-950/30 rounded-[18px]" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white tracking-tight">FamilyHub</h1>
        <p className="text-emerald-100/80 text-sm mt-1">Cloud-Synced Private Family Vault</p>
      </div>

      <div className="flex-1 -mt-10 rounded-t-[28px] bg-[#F6F8F7] dark:bg-[#05070E] px-5 pt-6 pb-8 flex flex-col items-center">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#111827]/85 border border-slate-200 dark:border-white/10 p-6 space-y-4 emerald-card-shadow"
        >
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10">
            {(['signin', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError('');
                  setMessage('');
                }}
                className={`py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                  mode === m ? 'bg-[#0F5132] dark:bg-emerald-500 text-white' : 'text-slate-500'
                }`}
              >
                {m === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Family Email Address"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-sm outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 p-2.5 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 p-2.5 text-xs text-[#0F5132] dark:text-emerald-300">
              {message}
            </div>
          )}

          <motion.button
            whileTap={FAMILYHUB_MOTION.pressTap}
            disabled={loading}
            type="submit"
            className="w-full py-3 rounded-xl bg-[#2ECC71] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'signin' ? 'Sign In to FamilyHub' : 'Create Family Account'}
          </motion.button>
        </motion.form>
      </div>
    </div>
  );
};
