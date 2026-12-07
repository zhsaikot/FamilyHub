import React from 'react';
import { Activity, Users, Wallet, CheckSquare, HeartPulse, Images, Home } from 'lucide-react';
import { ActivityLogItem, FamilyMember, formatRelativeTime } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';

interface ActivityStatusCardProps {
  logs: ActivityLogItem[];
  members: FamilyMember[];
  isSyncing: boolean;
}

const ACTION_META: Record<ActivityLogItem['actionType'], { label: string; color: string; icon: React.ElementType }> = {
  member: { label: 'Member', color: 'bg-emerald-50 text-[#0F5132] dark:bg-emerald-500/15 dark:text-emerald-300', icon: Users },
  finance: { label: 'Finance', color: 'bg-amber-50 text-[#B45309] dark:bg-amber-500/15 dark:text-amber-300', icon: Wallet },
  checklist: { label: 'Checklist', color: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300', icon: CheckSquare },
  medical: { label: 'Medical', color: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300', icon: HeartPulse },
  memory: { label: 'Memory', color: 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300', icon: Images },
  household: { label: 'Vault', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300', icon: Home },
};

export const ActivityStatusCard: React.FC<ActivityStatusCardProps> = ({ logs, members, isSyncing }) => {
  return (
    <div className="rounded-[22px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 emerald-card-shadow flex flex-col">
      {/* Status Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#0F5132] dark:text-emerald-400" />
          <h2 className="font-display text-base font-bold">Recent Activity & Status</h2>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30">
          <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-amber-400 animate-pulse' : 'bg-[#2ECC71]'}`} />
          <span className="text-[10px] font-bold text-[#0F5132] dark:text-emerald-300">
            {isSyncing ? 'Syncing...' : `Live · ${members.length} Members`}
          </span>
        </div>
      </div>

      {/* Activity Feed */}
      {logs.length === 0 ? (
        <div className="rounded-2xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200/70 dark:border-white/5 p-6 text-center text-xs text-slate-500">
          No recent changes yet. Any member, finance, checklist, or medical update will appear here live!
        </div>
      ) : (
        <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
          {logs.slice(0, 12).map((log) => {
            const meta = ACTION_META[log.actionType] || ACTION_META.household;
            const Icon = meta.icon;
            const matchedMember = members.find((m) => m.name === log.actorName);
            return (
              <div
                key={log.id}
                className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200/70 dark:border-white/5"
              >
                <PortraitAvatar
                  memberKey={matchedMember?.key || log.actorKey}
                  photoUrl={matchedMember?.photoUrl}
                  size={30}
                  ringColor="#2ECC71"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {log.actorName}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${meta.color}`}>
                      <Icon className="w-2.5 h-2.5" />
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                    {log.summary}
                  </p>
                </div>
                <span className="text-[10px] font-medium text-slate-400 shrink-0 whitespace-nowrap mt-0.5">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
