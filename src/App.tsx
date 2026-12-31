import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Session } from '@supabase/supabase-js';
import {
  Home,
  Users,
  Wallet,
  Images,
  HeartPulse,
  CheckSquare,
  Search,
  Lock,
  LogOut,
  Sun,
  Moon,
  Plus,
  Phone,
  ArrowUpRight,
  ArrowDownRight,
  Cake,
  Stethoscope,
  Pencil,
  UserPlus,
  CalendarDays,
  Settings2,
  Loader2,
  Trash2,
  PiggyBank,
  Landmark,
  X,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { ensureHouseholdAndSeed, fetchHouseholdBundle, uploadDataUrlToVault, logHouseholdActivity, normalizeStoragePath } from './lib/supabaseSync';
import { AuthScreen } from './components/AuthScreen';
import {
  FAMILY_MEMBERS,
  INITIAL_HOUSEHOLD,
  INITIAL_CATEGORIES,
  INITIAL_TRANSACTIONS,
  INITIAL_CHECKLISTS,
  INITIAL_MEMORIES,
  INITIAL_MEDICINES,
  INITIAL_CHECKUPS,
  INITIAL_REPORTS,
  INITIAL_SAVINGS_LOANS,
  FamilyMember,
  HouseholdInfo,
  FinanceCategory,
  MedicineItem,
  CheckupItem,
  MedicalReportItem,
  SavingsLoanItem,
  ActivityLogItem,
  formatBDT,
  calculateAge,
  getNextBirthday,
  getTimeGreeting,
  formatLiveDate,
  getMemberFinanceStats,
  Transaction,
  ChecklistItem,
  MemoryItem,
} from './data/familyData';
import { PortraitAvatar } from './components/PortraitAvatar';
import { FamilyHubLogo } from './components/FamilyHubLogo';
import { PinLockScreen } from './components/PinLockScreen';
import { FamilyTreeView } from './components/FamilyTreeView';
import { MemoriesView } from './components/MemoriesView';
import { MedicalVaultView } from './components/MedicalVaultView';
import { MemberModal } from './components/MemberModal';
import { HouseholdModal } from './components/HouseholdModal';
import { ChecklistModal } from './components/ChecklistModal';
import { TransactionModal } from './components/TransactionModal';
import { CategoryModal } from './components/CategoryModal';
import { MemberProfileModal } from './components/MemberProfileModal';
import { SavingsLoanModal } from './components/SavingsLoanModal';
import { InstallmentModal } from './components/InstallmentModal';
import { FinanceChartsRow } from './components/FinanceChartsRow';
import { ActivityStatusCard } from './components/ActivityStatusCard';
import { FAMILYHUB_MOTION } from './motion/presets';

type NavTab = 'home' | 'family' | 'finance' | 'memories' | 'medical' | 'lists';

function useStoredState<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [val, setVal] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore storage quota errors
    }
  }, [key, val]);
  return [val, setVal];
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [locked, setLocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fh_unlocked_v1') !== 'true';
    } catch {
      return true;
    }
  });
  const unlockApp = () => {
    try {
      localStorage.setItem('fh_unlocked_v1', 'true');
    } catch {
      // ignore
    }
    setLocked(false);
  };
  const lockApp = () => {
    try {
      localStorage.removeItem('fh_unlocked_v1');
    } catch {
      // ignore
    }
    setLocked(true);
  };
  const [darkMode, setDarkMode] = useStoredState<boolean>('fh_dark_mode_v1', false);
  const lang = 'en' as const;
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [familySubTab, setFamilySubTab] = useState<'directory' | 'tree'>('directory');

  // Live Clock for Date & Greeting
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  // Persisted Family, Household, Finance, Checklists, Memories
  const [members, setMembers] = useStoredState<FamilyMember[]>('fh_members_v1', FAMILY_MEMBERS);
  const [household, setHousehold] = useStoredState<HouseholdInfo>('fh_household_v1', INITIAL_HOUSEHOLD);
  const [categories, setCategories] = useStoredState<FinanceCategory[]>('fh_categories_v1', INITIAL_CATEGORIES);
  const [transactions, setTransactions] = useStoredState<Transaction[]>('fh_tx_v2', INITIAL_TRANSACTIONS);
  const [checklists, setChecklists] = useStoredState<ChecklistItem[]>('fh_lists_v1', INITIAL_CHECKLISTS);
  const [memories, setMemories] = useStoredState<MemoryItem[]>('fh_memories_v2', INITIAL_MEMORIES);
  const [medicines, setMedicines] = useStoredState<MedicineItem[]>('fh_meds_v2', INITIAL_MEDICINES);
  const [checkups, setCheckups] = useStoredState<CheckupItem[]>('fh_checkups_v1', INITIAL_CHECKUPS);
  const [reports, setReports] = useStoredState<MedicalReportItem[]>('fh_reports_v1', INITIAL_REPORTS);
  const [savingsLoans, setSavingsLoans] = useStoredState<SavingsLoanItem[]>('fh_savings_loans_v1', INITIAL_SAVINGS_LOANS);
  const [activityLogs, setActivityLogs] = useStoredState<ActivityLogItem[]>('fh_activity_v1', []);

  const [financeSubTab, setFinanceSubTab] = useState<'transactions' | 'savings'>('transactions');
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [balanceInput, setBalanceInput] = useState('');
  const [slModalOpen, setSlModalOpen] = useState(false);
  const [editingSl, setEditingSl] = useState<SavingsLoanItem | null>(null);

  const [financeMemberFilter, setFinanceMemberFilter] = useState<string>('All');
  const [financeMonthFilter, setFinanceMonthFilter] = useState<string>('All');
  const [listFilter, setListFilter] = useState<string>('All');
  const [quickAdd, setQuickAdd] = useState('');
  const [quickAddPrice, setQuickAddPrice] = useState('');

  const [fabOpen, setFabOpen] = useState(false);
  const [showAddTx, setShowAddTx] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  // Member, Profile & Household Modals
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [viewingMember, setViewingMember] = useState<FamilyMember | null>(null);
  const [householdModalOpen, setHouseholdModalOpen] = useState(false);
  const [editingChecklistItem, setEditingChecklistItem] = useState<ChecklistItem | null>(null);
  const [installmentTarget, setInstallmentTarget] = useState<SavingsLoanItem | null>(null);

  const loadCloudData = useCallback(async (hid: string) => {
    const bundle = await fetchHouseholdBundle(hid);
    setHousehold(bundle.household);
    if (bundle.members.length > 0) setMembers(bundle.members);
    if (bundle.categories.length > 0) setCategories(bundle.categories);
    setTransactions(bundle.transactions);
    setChecklists(bundle.checklists);
    setMemories(bundle.memories);
    setMedicines(bundle.medicines);
    setCheckups(bundle.checkups);
    setReports(bundle.reports);
    setSavingsLoans(bundle.savingsLoans);
    setActivityLogs(bundle.activityLogs);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setHouseholdId(null);
      return;
    }
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let syncTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleCloudSync = (hid: string) => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        if (!cancelled) loadCloudData(hid);
      }, 250);
    };

    (async () => {
      setDataLoading(true);
      setSyncError(null);
      try {
        const hid = await ensureHouseholdAndSeed(session.user);
        if (cancelled) return;
        setHouseholdId(hid);
        await loadCloudData(hid);

        const ch = supabase.channel(`fh-realtime-${hid}`);
        const tables = [
          'family_members',
          'finance_categories',
          'transactions',
          'checklists',
          'memories',
          'medicines',
          'checkups',
          'medical_reports',
          'savings_loans',
          'activity_logs',
        ];
        tables.forEach((table) => {
          ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `household_id=eq.${hid}` }, () => {
            scheduleCloudSync(hid);
          });
        });
        ch.on('postgres_changes', { event: '*', schema: 'public', table: 'households', filter: `id=eq.${hid}` }, () => {
          scheduleCloudSync(hid);
        });
        channel = ch.subscribe();
      } catch (err: unknown) {
        console.error('Supabase sync error:', err);
        if (!cancelled) setSyncError(err instanceof Error ? err.message : 'Cloud sync failed');
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (syncTimer) clearTimeout(syncTimer);
      if (channel) supabase.removeChannel(channel);
    };
  }, [session?.user?.id, loadCloudData]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', darkMode ? '#05070E' : '#0F5132');
    }
  }, [darkMode]);

  const loggedInEmail = session?.user?.email?.trim().toLowerCase();
  const currentMember =
    (loggedInEmail
      ? members.find((m) => m.email?.trim().toLowerCase() === loggedInEmail)
      : undefined) ||
    members.find((m) => m.relation.toLowerCase() === 'self') ||
    members[0];
  const currentFirstName = currentMember?.name.split(' ')[0] || session?.user?.email?.split('@')[0] || 'Member';
  const isCurrentAdmin = currentMember?.relation.toLowerCase() === 'self';

  const recordActivity = (actionType: ActivityLogItem['actionType'], summary: string) => {
    const actorName = currentMember?.name || session?.user?.email?.split('@')[0] || 'Member';
    const actorKey = currentMember?.key || 'ziaul';
    const newItem: ActivityLogItem = {
      id: `act_${Date.now()}`,
      actorName,
      actorKey,
      actionType,
      summary,
      createdAt: new Date().toISOString(),
    };
    setActivityLogs((prev) => [newItem, ...prev].slice(0, 20));
    if (householdId) {
      logHouseholdActivity(householdId, actorName, actorKey, actionType, summary);
    }
  };

  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const openingBalance = household.openingBalance ?? 0;
  const netBalance = openingBalance + totalIncome - totalExpense;

  const totalSavings = savingsLoans.filter((s) => s.kind === 'savings').reduce((a, s) => a + s.currentAmount, 0);
  const totalLoansRemaining = savingsLoans
    .filter((s) => s.kind === 'loan')
    .reduce((a, s) => a + Math.max(0, s.targetAmount - s.currentAmount), 0);

  const nextBday = getNextBirthday(members);
  const nextCheckup = checkups[0];
  const nextCheckupMember = nextCheckup ? members.find((m) => m.id === nextCheckup.memberId) : undefined;

  const getTxMonthKey = (dateStr: string): string => {
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return 'Other';
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
  };

  const formatMonthKeyLabel = (key: string): string => {
    if (key === 'All') return 'All Months';
    if (key === 'Other') return 'Other';
    const [y, m] = key.split('-').map(Number);
    if (!y || !m) return key;
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  const currentMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const availableMonths = Array.from(
    new Set([currentMonthKey, ...transactions.map((t) => getTxMonthKey(t.date))])
  )
    .filter((m) => m !== 'Other')
    .sort((a, b) => b.localeCompare(a));
  if (transactions.some((t) => getTxMonthKey(t.date) === 'Other')) {
    availableMonths.push('Other');
  }

  const untaggedTxCount = transactions.filter((t) => t.memberIds.length === 0).length;

  const filteredTransactions = transactions.filter((t) => {
    const matchesMember =
      financeMemberFilter === 'All'
        ? true
        : financeMemberFilter === 'Untagged'
        ? t.memberIds.length === 0
        : t.memberIds.includes(financeMemberFilter);
    const matchesMonth = financeMonthFilter === 'All' || getTxMonthKey(t.date) === financeMonthFilter;
    return matchesMember && matchesMonth;
  });

  const filteredIncomeTotal = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const filteredExpenseTotal = filteredTransactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const filteredNetTotal = filteredIncomeTotal - filteredExpenseTotal;

  const sortedChecklists = [...checklists]
    .filter((c) => listFilter === 'All' || c.category === listFilter)
    .sort((a, b) => Number(a.done) - Number(b.done));

  const remainingItems = checklists.filter((c) => !c.done);
  const remainingCost = remainingItems.reduce((s, c) => s + c.price, 0);

  const toggleCheck = async (id: number) => {
    const target = checklists.find((c) => c.id === id);
    if (!target) return;
    setChecklists((prev) => prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c)));
    recordActivity('checklist', `${!target.done ? 'Completed' : 'Reopened'} "${target.title}"`);
    if (householdId && target.dbId) {
      await supabase.from('checklists').update({ done: !target.done }).eq('id', target.dbId);
    }
  };

  const handleSaveMember = async (saved: FamilyMember) => {
    setMemberModalOpen(false);
    setEditingMember(null);
    let finalPhotoDisplay = saved.photoUrl;
    let dbPhoto = normalizeStoragePath(saved.photoUrl);
    if (householdId && saved.photoUrl?.startsWith('data:')) {
      const uploaded = await uploadDataUrlToVault(householdId, 'avatars', saved.photoUrl, saved.name);
      dbPhoto = uploaded.rawPath;
      finalPhotoDisplay = uploaded.displayUrl;
    }
    const nextMember = { ...saved, photoUrl: finalPhotoDisplay };
    const existing = members.find((m) => m.id === saved.id);
    const isUpdate = Boolean(existing);
    setMembers((prev) => (isUpdate ? prev.map((m) => (m.id === saved.id ? nextMember : m)) : [...prev, nextMember]));
    if (isUpdate && existing) {
      const diffs: string[] = [];
      if (existing.name !== saved.name) diffs.push(`Name -> ${saved.name}`);
      if (existing.bloodGroup !== saved.bloodGroup) diffs.push(`Blood -> ${saved.bloodGroup}`);
      if (existing.phone !== saved.phone) diffs.push(`Phone updated`);
      if (existing.location !== saved.location) diffs.push(`Location -> ${saved.location}`);
      if (existing.birthday !== saved.birthday) diffs.push(`Birthday updated`);
      if (existing.photoUrl !== saved.photoUrl) diffs.push(`DP updated`);
      recordActivity('member', `Updated ${saved.name}${diffs.length ? ` (${diffs.join(', ')})` : "'s profile"}`);
    } else {
      recordActivity('member', `Added ${saved.name} (${saved.relation}, ${saved.bloodGroup})`);
    }

    if (householdId) {
      const payload = {
        household_id: householdId,
        avatar_key: saved.key,
        name: saved.name,
        relation: saved.relation,
        parent_id: saved.parentId || null,
        birthday: saved.birthday,
        occupation: saved.occupation,
        location: saved.location,
        blood_group: saved.bloodGroup,
        phone: saved.phone,
        email: saved.email || null,
        photo_url: dbPhoto || null,
        allergies: saved.allergies || 'None',
        doctor: saved.doctor || '',
        ring_color: saved.ringColor,
      };
      if (isUpdate && saved.id.includes('-')) {
        await supabase.from('family_members').update(payload).eq('id', saved.id);
      } else {
        const { data } = await supabase.from('family_members').insert(payload).select('id').single();
        if (data?.id) {
          setMembers((prev) => prev.map((m) => (m.id === saved.id ? { ...m, id: data.id } : m)));
        }
      }
    }
  };

  const handleDeleteMember = async (id: string) => {
    const target = members.find((m) => m.id === id);
    setMembers((prev) => prev.filter((m) => m.id !== id));
    setMemberModalOpen(false);
    setEditingMember(null);
    if (target) recordActivity('member', `Removed ${target.name} from family`);
    if (householdId && id.includes('-')) {
      await supabase.from('family_members').delete().eq('id', id);
    }
  };

  const handleAddChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAdd.trim()) return;
    const title = quickAdd.trim();
    const assignedTo = listFilter === 'All' ? 'Household' : listFilter;
    const parsedPrice = quickAddPrice.trim() ? Math.max(0, Number(quickAddPrice) || 0) : 0;
    const tempId = Date.now();
    setChecklists((prev) => [{ id: tempId, title, category: assignedTo, price: parsedPrice, done: false }, ...prev]);
    setQuickAdd('');
    setQuickAddPrice('');
    recordActivity('checklist', `Added "${title}" for ${assignedTo}`);
    if (householdId) {
      const { data, error } = await supabase
        .from('checklists')
        .insert({ household_id: householdId, title, category: assignedTo, price: parsedPrice, done: false })
        .select('id')
        .single();
      if (error) {
        console.error('Checklist insert error:', error);
        setSyncError(`Checklist save failed: ${error.message}`);
      } else if (data?.id) {
        setSyncError(null);
        setChecklists((prev) => prev.map((c) => (c.id === tempId ? { ...c, dbId: data.id } : c)));
      }
    }
  };

  const renderChecklistAvatar = (category: string) => {
    const recipient = members.find((m) => m.name === category);
    if (recipient) {
      return (
        <span title={category} className="shrink-0 flex items-center">
          <PortraitAvatar memberKey={recipient.key} photoUrl={recipient.photoUrl} size={22} ringColor="#2ECC71" />
        </span>
      );
    }
    return (
      <span
        title={category}
        className="w-[22px] h-[22px] rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center shrink-0"
      >
        <Home className="w-3 h-3 text-[#0F5132] dark:text-emerald-400" />
      </span>
    );
  };

  const handleDeleteTx = async (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    setShowAddTx(false);
    setEditingTx(null);
    if (householdId && id.includes('-')) {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) {
        console.error('Transaction delete error:', error);
        setSyncError(`Transaction delete failed: ${error.message}`);
      } else {
        setSyncError(null);
      }
    }
  };

  const handleSaveTx = async (saved: Transaction) => {
    const isUpdate = transactions.some((t) => t.id === saved.id);
    setTransactions((prev) => (isUpdate ? prev.map((t) => (t.id === saved.id ? saved : t)) : [saved, ...prev]));
    setShowAddTx(false);
    setEditingTx(null);
    recordActivity('finance', `${isUpdate ? 'Updated' : 'Added'} ${saved.type}: ${saved.title} (${formatBDT(saved.amount)})`);
    if (householdId) {
      const validMemberIds = saved.memberIds.filter((id) => id.includes('-'));
      if (saved.memberIds.length > 0 && validMemberIds.length === 0) {
        console.warn('No UUID memberIds found for transaction:', saved.title, saved.memberIds);
      }
      const payload = {
        household_id: householdId,
        title: saved.title,
        method: saved.method,
        tx_date: saved.date,
        amount: saved.amount,
        type: saved.type,
        category: saved.category,
        member_ids: validMemberIds,
      };
      if (isUpdate && saved.id.includes('-')) {
        const { error } = await supabase.from('transactions').update(payload).eq('id', saved.id);
        if (error) {
          console.error('Transaction update error:', error);
          setSyncError(`Transaction update failed: ${error.message}`);
        } else {
          setSyncError(null);
        }
      } else {
        const { data, error } = await supabase.from('transactions').insert(payload).select('id').single();
        if (error) {
          console.error('Transaction insert error:', error);
          setSyncError(`Transaction save failed: ${error.message}`);
        } else if (data?.id) {
          setSyncError(null);
          setTransactions((prev) => prev.map((t) => (t.id === saved.id ? { ...t, id: data.id } : t)));
        }
      }
    }
  };

  const handleAddInstallment = async (
    item: SavingsLoanItem,
    amount: number,
    deductFromMain: boolean,
    method: Transaction['method']
  ) => {
    const newCurrent = item.currentAmount + amount;
    setSavingsLoans((prev) =>
      prev.map((s) => (s.id === item.id ? { ...s, currentAmount: newCurrent } : s))
    );
    setInstallmentTarget(null);

    if (householdId && item.id.includes('-')) {
      await supabase
        .from('savings_loans')
        .update({ current_amount: newCurrent })
        .eq('id', item.id);
    }

    if (deductFromMain) {
      const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const txTitle =
        item.kind === 'savings'
          ? `Savings Installment: ${item.title}`
          : `Loan Installment: ${item.title}`;
      const tx: Transaction = {
        id: `tx_${Date.now()}`,
        title: txTitle,
        method,
        date: todayStr,
        amount,
        type: 'expense',
        category: item.kind === 'savings' ? 'Savings' : 'Loan',
        memberIds: currentMember ? [currentMember.id] : [],
      };
      await handleSaveTx(tx);
    } else {
      recordActivity(
        'finance',
        `Added ${formatBDT(amount)} installment to ${item.title}`
      );
    }
  };

  const handleQuickMemory = () => {
    setMemories((prev) => [
      {
        id: String(Date.now()),
        title: `Evening Tea at ${household.location}`,
        bnTitle: 'সন্ধ্যার পারিবারিক আড্ডা',
        location: household.location,
        date: formatLiveDate(now, 'en'),
        photosCount: 6,
        tag: 'Trips',
        accent: '#2ECC71',
        memberKey: currentMember?.key || 'ziaul',
      },
      ...prev,
    ]);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8F7] dark:bg-[#05070E]">
        <Loader2 className="w-8 h-8 animate-spin text-[#0F5132] dark:text-emerald-400" />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  if (locked) {
    return <PinLockScreen lang={lang} onUnlock={unlockApp} />;
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const dockItems: Array<{ id: NavTab; label: string; icon: React.ElementType }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'family', label: 'Family', icon: Users },
    { id: 'finance', label: 'Finance', icon: Wallet },
    { id: 'memories', label: 'Memories', icon: Images },
    { id: 'medical', label: 'Medical', icon: HeartPulse },
  ];

  const greetingText = `${getTimeGreeting(now, lang)}, ${currentFirstName}`;
  const liveDateLabel = formatLiveDate(now, lang);

  const titleMap: Record<NavTab, { en: string; bn: string }> = {
    home: { en: greetingText, bn: greetingText },
    family: { en: 'Family Members', bn: 'পরিবারের সদস্যবৃন্দ' },
    finance: { en: 'Family Finance (৳)', bn: 'পারিবারিক হিসাব (৳)' },
    memories: { en: 'Family Memories', bn: 'পারিবারিক স্মৃতি' },
    lists: { en: 'Member Checklists', bn: 'কাজের তালিকা' },
    medical: { en: 'Medical Vault', bn: 'স্বাস্থ্য ভল্ট' },
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] dark:bg-[#05070E] text-slate-900 dark:text-slate-100 flex">
      {/* DESKTOP PREMIUM SIDEBAR */}
      <aside className="hidden lg:flex flex-col w-[264px] shrink-0 m-4 rounded-[24px] bg-gradient-to-b from-[#0B3D26] via-[#0F5132] to-[#072A1A] dark:from-[#0B1324] dark:via-[#090F1E] dark:to-[#05070E] text-white p-4 border border-white/15 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#2ECC71]/15 blur-2xl pointer-events-none" />

        {/* Brand */}
        <div className="flex items-center gap-3 px-1 mb-5 relative z-10">
          <FamilyHubLogo size={40} className="shadow-lg shadow-emerald-950/30 rounded-xl" />
          <div>
            <div className="font-display text-lg font-bold leading-tight">FamilyHub</div>
            <div className="text-[9px] font-bold tracking-widest text-emerald-300 uppercase">Private Vault</div>
          </div>
        </div>

        {/* Editable Household Switcher */}
        <button
          onClick={() => setHouseholdModalOpen(true)}
          className="w-full text-left rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 p-3 mb-3.5 relative z-10 transition-colors cursor-pointer group"
          title="Edit Household Details"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold truncate">{household.name}</span>
            <Pencil className="w-3 h-3 text-emerald-200 opacity-70 group-hover:opacity-100" />
          </div>
          <div className="text-[11px] text-emerald-200/80 mt-0.5 truncate">
            {members.length} Members · {household.location}
          </div>
        </button>

        {/* Quick Search */}
        <div className="flex items-center gap-2 rounded-xl bg-black/25 border border-white/10 px-3 py-2 mb-5 text-xs text-emerald-100/75">
          <Search className="w-3.5 h-3.5" />
          <span className="flex-1">Quick search...</span>
          <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-semibold">⌘K</span>
        </div>

        {/* Overview Nav */}
        <div className="text-[10px] font-bold tracking-wider text-emerald-300/75 px-2 mb-2">OVERVIEW</div>
        <nav className="space-y-1 mb-5">
          {[
            { id: 'home', label: 'Command Center', icon: Home },
            { id: 'family', label: 'Family Directory', icon: Users, badge: String(members.length) },
            { id: 'finance', label: 'Finance (৳ BDT)', icon: Wallet },
            { id: 'memories', label: 'Memories', icon: Images, badge: 'NEW', amber: true },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as NavTab)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer relative ${
                  active ? 'bg-white text-[#0F5132] shadow-md' : 'text-emerald-50/90 hover:bg-white/10'
                }`}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-[#2ECC71]" />}
                <Icon className="w-4 h-4" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.amber ? 'bg-[#F59E0B] text-white' : 'bg-[#2ECC71]/25 text-emerald-100'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Care & Tasks */}
        <div className="text-[10px] font-bold tracking-wider text-emerald-300/75 px-2 mb-2">CARE & TASKS</div>
        <nav className="space-y-1 flex-1">
          {[
            { id: 'lists', label: 'Checklists', icon: CheckSquare, badge: String(remainingItems.length) },
            { id: 'medical', label: 'Medical Vault', icon: HeartPulse, badge: '1', alert: true },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as NavTab)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer relative ${
                  active ? 'bg-white text-[#0F5132] shadow-md' : 'text-emerald-50/90 hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.alert ? 'bg-rose-500 text-white' : 'bg-[#2ECC71]/25 text-emerald-100'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Editable Profile Card */}
        <div className="rounded-2xl bg-white/10 border border-white/15 p-3 mt-4">
          <button
            onClick={() => {
              if (currentMember) {
                setEditingMember(currentMember);
                setMemberModalOpen(true);
              }
            }}
            className="w-full flex items-center gap-2.5 mb-3 text-left cursor-pointer group"
            title="Edit My Profile"
          >
            <PortraitAvatar memberKey={currentMember?.key || 'ziaul'} photoUrl={currentMember?.photoUrl} size={38} ringColor="#2ECC71" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold truncate flex items-center gap-1.5">
                {currentMember?.name || session?.user?.email?.split('@')[0] || 'Member'}
                <Pencil className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
              </div>
              <div className="text-[10px] text-emerald-200/80 truncate">
                {isCurrentAdmin ? 'Admin' : currentMember?.relation || 'Member'} · {currentMember?.location || household.location}
              </div>
            </div>
          </button>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={lockApp}
              className="py-1.5 rounded-lg bg-white/15 hover:bg-white/20 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Lock className="w-3 h-3" /> Lock
            </button>
            <button
              onClick={() => setDarkMode((d) => !d)}
              className="py-1.5 rounded-lg bg-[#2ECC71]/30 hover:bg-[#2ECC71]/40 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              {darkMode ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              {darkMode ? 'Dark' : 'Light'}
            </button>
            <button
              onClick={handleSignOut}
              className="py-1.5 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3 h-3" /> Out
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 pb-28 lg:pb-10">
        {/* Mobile Emerald Header */}
        <header className="lg:hidden bg-[#0F5132] dark:bg-[#0B1324] text-white px-4 pt-5 pb-9 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#2ECC71]/20 blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between gap-2.5 relative z-10">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-lg font-bold tracking-tight truncate">
                {titleMap[activeTab][lang]}
              </h1>
              <div className="text-[11px] text-emerald-100/90 mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 shrink-0">
                  <CalendarDays className="w-3 h-3 shrink-0" />
                  {liveDateLabel}
                </span>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setHouseholdModalOpen(true)}
                  className="inline-flex items-center gap-1 underline decoration-emerald-300/60 underline-offset-2 font-semibold cursor-pointer truncate max-w-[150px]"
                  title="Edit Household Info"
                >
                  <span className="truncate">{household.name}</span>
                  <Pencil className="w-2.5 h-2.5 shrink-0" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={lockApp}
                className="p-2 rounded-full bg-white/15 cursor-pointer"
                title="Lock Vault"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="p-2 rounded-full bg-white/15 cursor-pointer"
                title="Toggle Dark Mode"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentMember) {
                    setEditingMember(currentMember);
                    setMemberModalOpen(true);
                  }
                }}
                className="cursor-pointer"
                title="Edit My Profile"
              >
                <PortraitAvatar memberKey={currentMember?.key || 'ziaul'} photoUrl={currentMember?.photoUrl} size={32} ringColor="#2ECC71" />
              </button>
            </div>
          </div>
        </header>

        {/* Desktop Header */}
        <header className="hidden lg:flex items-center justify-between px-8 pt-7 pb-4">
          <div>
            <h1 className="font-display text-2xl font-bold">{titleMap[activeTab][lang]}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-medium text-[#0F5132] dark:text-emerald-400">
                <CalendarDays className="w-3.5 h-3.5" />
                {liveDateLabel}
              </span>
              <span>·</span>
              <button
                onClick={() => setHouseholdModalOpen(true)}
                className="hover:underline cursor-pointer"
              >
                {household.name} · {household.location}
              </button>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddTx(true)}
              className="px-4 py-2 rounded-full bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" /> Quick Add (৳)
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 -mt-4 lg:mt-0 rounded-t-[28px] lg:rounded-none bg-[#F6F8F7] dark:bg-[#05070E] px-4 lg:px-8 pt-7 lg:pt-2 max-w-6xl w-full mx-auto">
          {dataLoading && (
            <div className="mb-3 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Syncing with Supabase...
            </div>
          )}
          {syncError && (
            <div className="mb-3 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold">
              Sync Error: {syncError}
            </div>
          )}
          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
              <motion.div key="home" {...FAMILYHUB_MOTION.viewSlide} className="space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 relative pt-2.5">
                    <div className="mx-4 h-6 rounded-t-[18px] bg-[#F59E0B]" />
                    <div className="-mt-3 rounded-[24px] bg-gradient-to-br from-[#0B3D26] via-[#0F5132] to-[#082E1D] dark:from-[#111827] dark:to-[#0B1324] border border-emerald-900/30 dark:border-emerald-500/35 p-5 text-white emerald-card-shadow">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-emerald-50">
                          {lang === 'en' ? 'Net Family Balance' : 'পরিবারের মোট ব্যালেন্স'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold tabular-nums">
                            {(() => {
                              const cmTx = transactions.filter((t) => getTxMonthKey(t.date) === currentMonthKey);
                              const cmNet =
                                cmTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0) -
                                cmTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
                              return `${formatMonthKeyLabel(currentMonthKey)}: ${cmNet >= 0 ? '+' : '-'}${formatBDT(Math.abs(cmNet))}`;
                            })()}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setBalanceInput(String(netBalance));
                              setBalanceModalOpen(true);
                            }}
                            className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer"
                            title="Edit Main Balance"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="font-display tabular-nums text-3xl lg:text-4xl font-extrabold mt-1.5 mb-4">
                        {formatBDT(netBalance)}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-white dark:bg-emerald-500/10 p-3 flex items-center gap-2.5 text-slate-900 dark:text-white">
                          <div className="w-8 h-8 rounded-full bg-[#2ECC71] text-white flex items-center justify-center shrink-0">
                            <ArrowUpRight className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-display tabular-nums text-sm font-bold">{formatBDT(totalIncome)}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-300">All-Time Income</div>
                          </div>
                        </div>
                        <div className="rounded-2xl bg-white dark:bg-amber-500/10 p-3 flex items-center gap-2.5 text-slate-900 dark:text-white">
                          <div className="w-8 h-8 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                            <ArrowDownRight className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-display tabular-nums text-sm font-bold">{formatBDT(totalExpense)}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-300">All-Time Expense</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Spotlights */}
                  <div className="lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-3">
                    {nextBday && (
                      <motion.div
                        whileTap={FAMILYHUB_MOTION.pressTap}
                        onClick={() => setActiveTab('family')}
                        className="rounded-[20px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 emerald-card-shadow flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center gap-1 text-[10px] font-bold text-[#F59E0B]">
                            <Cake className="w-3.5 h-3.5" /> NEXT BIRTHDAY
                          </div>
                          <div className="font-display text-sm font-bold mt-1">{nextBday.member.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {nextBday.daysLeft === 0 ? 'Today!' : `In ${nextBday.daysLeft} Days`} · {nextBday.dateLabel}
                          </div>
                        </div>
                        <PortraitAvatar memberKey={nextBday.member.key} photoUrl={nextBday.member.photoUrl} size={38} ringColor="#F59E0B" className="hidden sm:block" />
                      </motion.div>
                    )}

                    <motion.div
                      whileTap={FAMILYHUB_MOTION.pressTap}
                      onClick={() => setActiveTab('medical')}
                      className="rounded-[20px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 emerald-card-shadow flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center gap-1 text-[10px] font-bold text-rose-500">
                          <Stethoscope className="w-3.5 h-3.5" /> DOCTOR CHECKUP
                        </div>
                        <div className="font-display text-sm font-bold mt-1">
                          {nextCheckup ? `${nextCheckupMember?.name.split(' ')[0] || 'Family'} (${nextCheckup.title})` : 'No Checkup'}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {nextCheckup ? nextCheckup.dateTime : 'Tap to schedule'}
                        </div>
                      </div>
                      <PortraitAvatar memberKey={nextCheckupMember?.key || 'abbu'} photoUrl={nextCheckupMember?.photoUrl} size={38} ringColor="#EF4444" className="hidden sm:block" />
                    </motion.div>
                  </div>
                </div>

                {/* Bottom Bento Row: Pending Checklists (Left / Mobile Top) + Activity & Status Bar (Right / Mobile Bottom) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-5 rounded-[22px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 emerald-card-shadow">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-display text-base font-bold">
                        {lang === 'en' ? 'Pending Checklists' : 'বাকি কাজের তালিকা'}
                      </h2>
                      <button
                        onClick={() => setActiveTab('lists')}
                        className="text-xs font-semibold text-[#0F5132] dark:text-emerald-400 cursor-pointer"
                      >
                        See all →
                      </button>
                    </div>
                    <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                      {[...checklists]
                        .sort((a, b) => Number(a.done) - Number(b.done))
                        .map((item) => (
                        <div
                          key={item.id}
                          onClick={() => toggleCheck(item.id)}
                          className={`flex items-center gap-3 p-3 rounded-2xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200/70 dark:border-white/5 cursor-pointer transition-opacity ${
                            item.done ? 'opacity-50' : ''
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-bold shrink-0 ${
                              item.done ? 'bg-[#2ECC71] border-[#2ECC71] text-white' : 'border-slate-400'
                            }`}
                          >
                            {item.done ? '✓' : ''}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-xs font-semibold truncate ${item.done ? 'line-through text-slate-400' : ''}`}>
                              {item.title}
                            </div>
                          </div>
                          {renderChecklistAvatar(item.category)}
                          <div className="font-display tabular-nums text-xs font-bold text-[#0F5132] dark:text-emerald-400 shrink-0">
                            {formatBDT(item.price)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <ActivityStatusCard logs={activityLogs} members={members} isSyncing={dataLoading} />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'family' && (
              <motion.div key="family" {...FAMILYHUB_MOTION.viewSlide} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid grid-cols-2 p-1 rounded-2xl bg-white dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 w-64">
                    <button
                      onClick={() => setFamilySubTab('directory')}
                      className={`py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                        familySubTab === 'directory' ? 'bg-[#0F5132] dark:bg-emerald-500 text-white' : 'text-slate-500'
                      }`}
                    >
                      Directory
                    </button>
                    <button
                      onClick={() => setFamilySubTab('tree')}
                      className={`py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                        familySubTab === 'tree' ? 'bg-[#0F5132] dark:bg-emerald-500 text-white' : 'text-slate-500'
                      }`}
                    >
                      Family Tree
                    </button>
                  </div>

                  <motion.button
                    whileTap={FAMILYHUB_MOTION.pressTap}
                    onClick={() => {
                      setEditingMember(null);
                      setMemberModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-full bg-[#0F5132] dark:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add Member
                  </motion.button>
                </div>

                {familySubTab === 'directory' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {members.map((m) => {
                      const stats = getMemberFinanceStats(m.id, transactions);
                      return (
                        <motion.div
                          key={m.id}
                          whileTap={FAMILYHUB_MOTION.pressTap}
                          onClick={() => setViewingMember(m)}
                          className="rounded-[20px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3.5 sm:p-4 flex items-center gap-3 emerald-card-shadow cursor-pointer hover:border-[#2ECC71]/60 transition-colors"
                        >
                          <PortraitAvatar memberKey={m.key} photoUrl={m.photoUrl} size={46} ringColor={m.ringColor} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-display text-sm font-bold truncate">
                                {m.name}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-400 text-[10px] font-semibold whitespace-nowrap shrink-0">
                                {m.relation} · {calculateAge(m.birthday)}y
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {m.occupation} · {m.location}
                            </div>
                            <div className="flex items-center gap-2.5 text-[11px] mt-1 tabular-nums">
                              <span className="text-[#0F5132] dark:text-emerald-400 font-semibold">+{formatBDT(stats.income)}</span>
                              <span className="text-[#F59E0B] font-semibold">-{formatBDT(stats.expense)}</span>
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 text-rose-600 dark:text-rose-400 text-[11px] font-bold">
                              {m.bloodGroup}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingMember(m);
                                  setMemberModalOpen(true);
                                }}
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
                                title="Edit Details"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={`tel:${m.phone}`}
                                onClick={(e) => e.stopPropagation()}
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 flex items-center justify-center text-[#0F5132] dark:text-emerald-400"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                ) : (
                  <FamilyTreeView
                    members={members}
                    transactions={transactions}
                    onOpenMedical={() => setActiveTab('medical')}
                    onEditMember={(m) => {
                      setEditingMember(m);
                      setMemberModalOpen(true);
                    }}
                  />
                )}
              </motion.div>
            )}

            {activeTab === 'finance' && (
              <motion.div key="finance" {...FAMILYHUB_MOTION.viewSlide} className="space-y-4">
                {/* Main Balance + Sub-Tab Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="grid grid-cols-2 p-1 rounded-2xl bg-white dark:bg-[#0F1629] border border-slate-200 dark:border-white/10">
                    <button
                      onClick={() => setFinanceSubTab('transactions')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                        financeSubTab === 'transactions' ? 'bg-[#0F5132] dark:bg-emerald-500 text-white' : 'text-slate-500'
                      }`}
                    >
                      Transactions
                    </button>
                    <button
                      onClick={() => setFinanceSubTab('savings')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                        financeSubTab === 'savings' ? 'bg-[#0F5132] dark:bg-emerald-500 text-white' : 'text-slate-500'
                      }`}
                    >
                      Savings & Loans
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setBalanceInput(String(netBalance));
                        setBalanceModalOpen(true);
                      }}
                      className="px-3 py-2 rounded-full bg-white dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3 text-[#0F5132] dark:text-emerald-400" />
                      Balance: {formatBDT(netBalance)}
                    </button>
                    {financeSubTab === 'transactions' ? (
                      <>
                        <button
                          onClick={() => setCategoryModalOpen(true)}
                          className="p-2 rounded-full bg-white dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 cursor-pointer"
                          title="Manage Categories"
                        >
                          <Settings2 className="w-4 h-4 text-[#0F5132] dark:text-emerald-400" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingTx(null);
                            setShowAddTx(true);
                          }}
                          className="px-3.5 py-2 rounded-full bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-sm transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingSl(null);
                          setSlModalOpen(true);
                        }}
                        className="px-3.5 py-2 rounded-full bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-sm transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Savings / Loan
                      </button>
                    )}
                  </div>
                </div>

                {financeSubTab === 'savings' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-[20px] bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-4">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] dark:text-emerald-400">
                          <PiggyBank className="w-4 h-4" /> Total Savings
                        </div>
                        <div className="font-display tabular-nums text-xl font-bold text-[#0F5132] dark:text-emerald-300 mt-1">
                          {formatBDT(totalSavings)}
                        </div>
                      </div>
                      <div className="rounded-[20px] bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 p-4">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309] dark:text-amber-400">
                          <Landmark className="w-4 h-4" /> Loans Remaining
                        </div>
                        <div className="font-display tabular-nums text-xl font-bold text-[#B45309] dark:text-amber-300 mt-1">
                          {formatBDT(totalLoansRemaining)}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {savingsLoans.map((item) => {
                        const pct = item.targetAmount > 0 ? Math.min(100, Math.round((item.currentAmount / item.targetAmount) * 100)) : 0;
                        const isSav = item.kind === 'savings';
                        return (
                          <div
                            key={item.id}
                            className="rounded-[20px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 space-y-2.5 emerald-card-shadow"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                      isSav
                                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-400'
                                        : 'bg-amber-50 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-400'
                                    }`}
                                  >
                                    {item.kind}
                                  </span>
                                  <h4 className="font-display text-sm font-bold">{item.title}</h4>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {item.institution} · Target: {item.dueDate}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => setInstallmentTarget(item)}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                                    isSav
                                      ? 'bg-[#0F5132] hover:bg-[#0B3D26] dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white'
                                      : 'bg-[#F59E0B] hover:bg-[#D97706] text-white'
                                  }`}
                                >
                                  <Plus className="w-3 h-3" /> Installment
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingSl(item);
                                    setSlModalOpen(true);
                                  }}
                                  className="w-7 h-7 rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={async () => {
                                    setSavingsLoans((prev) => prev.filter((s) => s.id !== item.id));
                                    if (householdId && item.id.includes('-')) {
                                      await supabase.from('savings_loans').delete().eq('id', item.id);
                                    }
                                  }}
                                  className="w-7 h-7 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between text-xs mb-1 tabular-nums">
                                <span className="font-semibold">
                                  {isSav ? 'Saved' : 'Paid'}: {formatBDT(item.currentAmount)}
                                </span>
                                <span className="text-slate-500">
                                  {pct}% of {formatBDT(item.targetAmount)}
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${isSav ? 'bg-[#2ECC71]' : 'bg-[#F59E0B]'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <>
                {/* Monthly Filter Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-xs font-semibold text-slate-400 flex items-center gap-1 shrink-0">
                    <CalendarDays className="w-3.5 h-3.5" /> Month:
                  </span>
                  {['All', ...availableMonths].map((mKey) => (
                    <button
                      key={mKey}
                      onClick={() => setFinanceMonthFilter(mKey)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                        financeMonthFilter === mKey
                          ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                          : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {formatMonthKeyLabel(mKey)}
                    </button>
                  ))}
                </div>

                {/* Monthly / Filtered Income, Expense & Net Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-[18px] bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-3.5">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0F5132] dark:text-emerald-400">
                      <ArrowUpRight className="w-3.5 h-3.5" /> Total Income
                    </div>
                    <div className="font-display tabular-nums text-base sm:text-lg font-bold text-[#0F5132] dark:text-emerald-300 mt-0.5">
                      {formatBDT(filteredIncomeTotal)}
                    </div>
                  </div>
                  <div className="rounded-[18px] bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 p-3.5">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
                      <ArrowDownRight className="w-3.5 h-3.5" /> Total Expenses
                    </div>
                    <div className="font-display tabular-nums text-base sm:text-lg font-bold text-[#B45309] dark:text-amber-300 mt-0.5">
                      {formatBDT(filteredExpenseTotal)}
                    </div>
                  </div>
                  <div className="rounded-[18px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3.5">
                    <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500">
                      <span>Net ({formatMonthKeyLabel(financeMonthFilter)})</span>
                      <span className="text-[10px] text-slate-400">{filteredTransactions.length} txns</span>
                    </div>
                    <div
                      className={`font-display tabular-nums text-base sm:text-lg font-bold mt-0.5 ${
                        filteredNetTotal >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-500'
                      }`}
                    >
                      {filteredNetTotal >= 0 ? '+' : '-'} {formatBDT(Math.abs(filteredNetTotal))}
                    </div>
                  </div>
                </div>

                {/* Expense Donut + Income Donut + Income vs Expense Spider Chart */}
                <FinanceChartsRow
                  categories={categories}
                  filteredTransactions={filteredTransactions}
                  filteredIncomeTotal={filteredIncomeTotal}
                  filteredExpenseTotal={filteredExpenseTotal}
                />

                {/* Dynamic Member Filter Chips */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    onClick={() => setFinanceMemberFilter('All')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                      financeMemberFilter === 'All'
                        ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                        : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                    }`}
                  >
                    All Members
                  </button>
                  {(untaggedTxCount > 0 || financeMemberFilter === 'Untagged') && (
                    <button
                      onClick={() => setFinanceMemberFilter('Untagged')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                        financeMemberFilter === 'Untagged'
                          ? 'bg-[#F59E0B] text-white border-transparent'
                          : 'bg-amber-50 dark:bg-amber-500/10 text-[#B45309] dark:text-amber-400 border-amber-200 dark:border-amber-500/30'
                      }`}
                    >
                      Untagged ({untaggedTxCount})
                    </button>
                  )}
                  {members.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setFinanceMemberFilter(m.id)}
                      className={`pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                        financeMemberFilter === m.id
                          ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                          : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <PortraitAvatar memberKey={m.key} photoUrl={m.photoUrl} size={20} ringColor="#2ECC71" />
                      {m.name.split(' ')[0]}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {filteredTransactions.map((tx) => {
                    const taggedMembers = members.filter((m) => tx.memberIds.includes(m.id));
                    return (
                      <div
                        key={tx.id}
                        onClick={() => {
                          setEditingTx(tx);
                          setShowAddTx(true);
                        }}
                        className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3.5 flex items-center justify-between gap-3 emerald-card-shadow cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate">{tx.title}</span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                              {tx.category}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="font-semibold text-[#0F5132] dark:text-emerald-400">{tx.method}</span> · {tx.date}
                          </div>
                          {taggedMembers.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {taggedMembers.map((tm) => (
                                <span
                                  key={tm.id}
                                  className="inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-300 text-[10px] font-semibold"
                                >
                                  <PortraitAvatar memberKey={tm.key} photoUrl={tm.photoUrl} size={14} ringColor="#2ECC71" />
                                  {tm.name.split(' ')[0]}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div
                            className={`font-display tabular-nums text-sm font-bold ${
                              tx.type === 'income' ? 'text-[#2ECC71]' : 'text-[#F59E0B]'
                            }`}
                          >
                            {tx.type === 'income' ? '+' : '-'} {formatBDT(tx.amount)}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingTx(tx);
                              setShowAddTx(true);
                            }}
                            className="w-7 h-7 rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-300 cursor-pointer"
                            title="Edit Transaction"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTx(tx.id);
                            }}
                            className="w-7 h-7 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-500 hover:text-rose-600 cursor-pointer"
                            title="Delete Transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                  </>
                )}
              </motion.div>
            )}

            {activeTab === 'memories' && (
              <motion.div key="memories" {...FAMILYHUB_MOTION.viewSlide}>
                <MemoriesView
                  memories={memories}
                  members={members}
                  onSaveMemory={async (item) => {
                    let displayUrl = item.imageUrl;
                    let dbUrl = normalizeStoragePath(item.imageUrl);
                    if (householdId && item.imageUrl?.startsWith('data:')) {
                      const up = await uploadDataUrlToVault(householdId, 'memories', item.imageUrl, item.title);
                      dbUrl = up.rawPath;
                      displayUrl = up.displayUrl;
                    }
                    const nextMem = { ...item, imageUrl: displayUrl };
                    const isUpdate = memories.some((m) => m.id === item.id);
                    setMemories((prev) => (isUpdate ? prev.map((m) => (m.id === item.id ? nextMem : m)) : [nextMem, ...prev]));
                    if (householdId) {
                      const payload = {
                        household_id: householdId,
                        title: item.title,
                        location: item.location,
                        memory_date: item.date,
                        photos_count: item.photosCount,
                        tag: item.tag,
                        featured: !!item.featured,
                        accent: item.accent,
                        member_key: item.memberKey,
                        image_url: dbUrl || null,
                        member_ids: (item.memberIds || []).filter((id) => id.includes('-')),
                      };
                      if (isUpdate && item.id.includes('-')) {
                        await supabase.from('memories').update(payload).eq('id', item.id);
                      } else {
                        const { data } = await supabase.from('memories').insert(payload).select('id').single();
                        if (data?.id) setMemories((prev) => prev.map((m) => (m.id === item.id ? { ...m, id: data.id } : m)));
                      }
                    }
                  }}
                  onDeleteMemory={async (id) => {
                    setMemories((prev) => prev.filter((m) => m.id !== id));
                    if (householdId && id.includes('-')) await supabase.from('memories').delete().eq('id', id);
                  }}
                />
              </motion.div>
            )}

            {activeTab === 'lists' && (
              <motion.div key="lists" {...FAMILYHUB_MOTION.viewSlide} className="space-y-4">
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    onClick={() => setListFilter('All')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                      listFilter === 'All'
                        ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                        : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setListFilter('Household')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                      listFilter === 'Household'
                        ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                        : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                    }`}
                  >
                    Household
                  </button>
                  {members.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setListFilter(m.name)}
                      className={`pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                        listFilter === m.name
                          ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                          : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <PortraitAvatar memberKey={m.key} photoUrl={m.photoUrl} size={18} ringColor="#2ECC71" />
                      {m.name.split(' ')[0]}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={handleAddChecklist}
                  className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-2 flex flex-wrap sm:flex-nowrap gap-2 emerald-card-shadow"
                >
                  <input
                    value={quickAdd}
                    onChange={(e) => setQuickAdd(e.target.value)}
                    placeholder={`Add item${listFilter !== 'All' ? ` for ${listFilter.split(' ')[0]}` : ''} (e.g. Miniket Rice 25kg)...`}
                    className="flex-1 min-w-[160px] bg-transparent px-3 py-1.5 text-sm outline-none"
                  />
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="flex items-center bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1.5 flex-1 sm:flex-initial">
                      <span className="text-xs font-bold text-slate-400 mr-1">৳</span>
                      <input
                        type="number"
                        min="0"
                        value={quickAddPrice}
                        onChange={(e) => setQuickAddPrice(e.target.value)}
                        placeholder="Est. ৳"
                        className="w-full sm:w-20 bg-transparent text-xs font-semibold outline-none tabular-nums"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#0F5132] hover:bg-[#0B3D26] dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </form>

                <div className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 px-4 py-3 flex justify-between text-xs emerald-card-shadow">
                  <span className="text-slate-500">{remainingItems.length} items remaining</span>
                  <span className="font-display font-bold text-[#0F5132] dark:text-emerald-400 tabular-nums">
                    Est. {formatBDT(remainingCost)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {sortedChecklists.map((item) => (
                    <motion.div
                      layout
                      key={item.id}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 emerald-card-shadow transition-opacity ${
                        item.done ? 'opacity-50' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleCheck(item.id)}
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-bold shrink-0 cursor-pointer ${
                          item.done ? 'bg-[#2ECC71] border-[#2ECC71] text-white' : 'border-slate-400'
                        }`}
                      >
                        {item.done ? '✓' : ''}
                      </button>
                      <div
                        onClick={() => toggleCheck(item.id)}
                        className="flex-1 min-w-0 cursor-pointer"
                      >
                        <div className={`text-sm font-semibold truncate ${item.done ? 'line-through text-slate-400' : ''}`}>
                          {item.title}
                        </div>
                      </div>
                      {renderChecklistAvatar(item.category)}
                      <div className="font-display tabular-nums text-xs font-bold text-[#0F5132] dark:text-emerald-400 shrink-0">
                        {formatBDT(item.price)}
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingChecklistItem(item)}
                        className="w-7 h-7 rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-300 shrink-0 cursor-pointer"
                        title="Edit Checklist Item"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'medical' && (
              <motion.div key="medical" {...FAMILYHUB_MOTION.viewSlide}>
                <MedicalVaultView
                  members={members}
                  medicines={medicines}
                  checkups={checkups}
                  reports={reports}
                  onSaveMed={async (item) => {
                    const isUpdate = medicines.some((m) => m.id === item.id);
                    setMedicines((prev) => (isUpdate ? prev.map((m) => (m.id === item.id ? item : m)) : [...prev, item]));
                    if (householdId && item.memberId.includes('-')) {
                      const payload = { household_id: householdId, member_id: item.memberId, name: item.name, note: item.note, slots: item.slots || [] };
                      if (isUpdate && item.id.includes('-')) await supabase.from('medicines').update(payload).eq('id', item.id);
                      else {
                        const { data } = await supabase.from('medicines').insert(payload).select('id').single();
                        if (data?.id) setMedicines((prev) => prev.map((m) => (m.id === item.id ? { ...m, id: data.id } : m)));
                      }
                    }
                  }}
                  onDeleteMed={async (id) => {
                    setMedicines((prev) => prev.filter((m) => m.id !== id));
                    if (householdId && id.includes('-')) await supabase.from('medicines').delete().eq('id', id);
                  }}
                  onSaveCheckup={async (item) => {
                    const isUpdate = checkups.some((c) => c.id === item.id);
                    setCheckups((prev) => (isUpdate ? prev.map((c) => (c.id === item.id ? item : c)) : [...prev, item]));
                    if (householdId && item.memberId.includes('-')) {
                      const payload = { household_id: householdId, member_id: item.memberId, title: item.title, hospital: item.hospital, doctor: item.doctor, date_time: item.dateTime };
                      if (isUpdate && item.id.includes('-')) await supabase.from('checkups').update(payload).eq('id', item.id);
                      else {
                        const { data } = await supabase.from('checkups').insert(payload).select('id').single();
                        if (data?.id) setCheckups((prev) => prev.map((c) => (c.id === item.id ? { ...c, id: data.id } : c)));
                      }
                    }
                  }}
                  onDeleteCheckup={async (id) => {
                    setCheckups((prev) => prev.filter((c) => c.id !== id));
                    if (householdId && id.includes('-')) await supabase.from('checkups').delete().eq('id', id);
                  }}
                  onSaveReport={async (item) => {
                    let displayUrl = item.fileDataUrl;
                    let dbUrl = normalizeStoragePath(item.fileDataUrl);
                    if (householdId && item.fileDataUrl?.startsWith('data:')) {
                      const up = await uploadDataUrlToVault(householdId, 'reports', item.fileDataUrl, item.fileName || item.title);
                      dbUrl = up.rawPath;
                      displayUrl = up.displayUrl;
                    }
                    const nextRep = { ...item, fileDataUrl: displayUrl };
                    const isUpdate = reports.some((r) => r.id === item.id);
                    setReports((prev) => (isUpdate ? prev.map((r) => (r.id === item.id ? nextRep : r)) : [nextRep, ...prev]));
                    if (householdId && item.memberId.includes('-')) {
                      const payload = {
                        household_id: householdId,
                        member_id: item.memberId,
                        title: item.title,
                        file_type: item.fileType,
                        report_date: item.date,
                        file_name: item.fileName || item.title,
                        file_data_url: dbUrl || null,
                      };
                      if (isUpdate && item.id.includes('-')) await supabase.from('medical_reports').update(payload).eq('id', item.id);
                      else {
                        const { data } = await supabase.from('medical_reports').insert(payload).select('id').single();
                        if (data?.id) setReports((prev) => prev.map((r) => (r.id === item.id ? { ...r, id: data.id } : r)));
                      }
                    }
                  }}
                  onDeleteReport={async (id) => {
                    setReports((prev) => prev.filter((r) => r.id !== id));
                    if (householdId && id.includes('-')) await supabase.from('medical_reports').delete().eq('id', id);
                  }}
                />
              </motion.div>
            )}
            {balanceModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const desiredNet = Number(balanceInput);
                if (Number.isNaN(desiredNet)) return;
                const newOpening = desiredNet - totalIncome + totalExpense;
                setHousehold((prev) => ({ ...prev, openingBalance: newOpening }));
                setBalanceModalOpen(false);
                recordActivity('finance', `Updated Main Balance to ${formatBDT(desiredNet)}`);
                if (householdId) {
                  await supabase.from('households').update({ opening_balance: newOpening }).eq('id', householdId);
                }
              }}
              className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-display text-base font-bold">Edit Main Balance (৳ BDT)</h3>
                <button type="button" onClick={() => setBalanceModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <p className="text-xs text-slate-500">
                Enter your current actual family balance. Future income & expenses will add/subtract from this.
              </p>
              <input
                required
                type="number"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-base font-bold outline-none"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#2ECC71] text-white text-sm font-bold cursor-pointer">
                Update Main Balance
              </button>
            </form>
          </motion.div>
        )}

        {slModalOpen && (
          <SavingsLoanModal
            item={editingSl}
            onClose={() => {
              setSlModalOpen(false);
              setEditingSl(null);
            }}
            onSave={async (saved) => {
              const isUpdate = savingsLoans.some((s) => s.id === saved.id);
              setSavingsLoans((prev) => (isUpdate ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved]));
              setSlModalOpen(false);
              setEditingSl(null);
              if (householdId) {
                const payload = {
                  household_id: householdId,
                  kind: saved.kind,
                  title: saved.title,
                  institution: saved.institution,
                  target_amount: saved.targetAmount,
                  current_amount: saved.currentAmount,
                  due_date: saved.dueDate,
                };
                if (isUpdate && saved.id.includes('-')) {
                  await supabase.from('savings_loans').update(payload).eq('id', saved.id);
                } else {
                  const { data } = await supabase.from('savings_loans').insert(payload).select('id').single();
                  if (data?.id) setSavingsLoans((prev) => prev.map((s) => (s.id === saved.id ? { ...s, id: data.id } : s)));
                }
              }
            }}
            onDelete={async (id) => {
              setSavingsLoans((prev) => prev.filter((s) => s.id !== id));
              setSlModalOpen(false);
              setEditingSl(null);
              if (householdId && id.includes('-')) await supabase.from('savings_loans').delete().eq('id', id);
            }}
          />
        )}

        {installmentTarget && (
          <InstallmentModal
            item={installmentTarget}
            netBalance={netBalance}
            onClose={() => setInstallmentTarget(null)}
            onConfirm={(amount, deductFromMain, method) =>
              handleAddInstallment(installmentTarget, amount, deductFromMain, method)
            }
          />
        )}
      </AnimatePresence>
        </main>
      </div>

      {/* MOBILE MORPHING + FAB (hidden on Checklists & Medical so it never overlaps Add/time pills) */}
      {activeTab !== 'lists' && activeTab !== 'medical' && (
      <div className="lg:hidden fixed right-4 bottom-24 z-40 flex flex-col items-end gap-2">
        <AnimatePresence>
          {fabOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.92 }}
              transition={FAMILYHUB_MOTION.tactileSpring}
              className="flex flex-col gap-2"
            >
              <button
                onClick={() => {
                  setFabOpen(false);
                  setShowAddTx(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs font-semibold shadow-lg cursor-pointer"
              >
                💸 Add Expense (৳)
              </button>
              <button
                onClick={() => {
                  setFabOpen(false);
                  setEditingMember(null);
                  setMemberModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs font-semibold shadow-lg cursor-pointer"
              >
                👤 Add Family Member
              </button>
            </motion.div>
          )}
          {balanceModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const desiredNet = Number(balanceInput);
                if (Number.isNaN(desiredNet)) return;
                const newOpening = desiredNet - totalIncome + totalExpense;
                setHousehold((prev) => ({ ...prev, openingBalance: newOpening }));
                setBalanceModalOpen(false);
                recordActivity('finance', `Updated Main Balance to ${formatBDT(desiredNet)}`);
                if (householdId) {
                  await supabase.from('households').update({ opening_balance: newOpening }).eq('id', householdId);
                }
              }}
              className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-display text-base font-bold">Edit Main Balance (৳ BDT)</h3>
                <button type="button" onClick={() => setBalanceModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <p className="text-xs text-slate-500">
                Enter your current actual family balance. Future income & expenses will add/subtract from this.
              </p>
              <input
                required
                type="number"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-base font-bold outline-none"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#2ECC71] text-white text-sm font-bold cursor-pointer">
                Update Main Balance
              </button>
            </form>
          </motion.div>
        )}

        {slModalOpen && (
          <SavingsLoanModal
            item={editingSl}
            onClose={() => {
              setSlModalOpen(false);
              setEditingSl(null);
            }}
            onSave={async (saved) => {
              const isUpdate = savingsLoans.some((s) => s.id === saved.id);
              setSavingsLoans((prev) => (isUpdate ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved]));
              setSlModalOpen(false);
              setEditingSl(null);
              if (householdId) {
                const payload = {
                  household_id: householdId,
                  kind: saved.kind,
                  title: saved.title,
                  institution: saved.institution,
                  target_amount: saved.targetAmount,
                  current_amount: saved.currentAmount,
                  due_date: saved.dueDate,
                };
                if (isUpdate && saved.id.includes('-')) {
                  await supabase.from('savings_loans').update(payload).eq('id', saved.id);
                } else {
                  const { data } = await supabase.from('savings_loans').insert(payload).select('id').single();
                  if (data?.id) setSavingsLoans((prev) => prev.map((s) => (s.id === saved.id ? { ...s, id: data.id } : s)));
                }
              }
            }}
            onDelete={async (id) => {
              setSavingsLoans((prev) => prev.filter((s) => s.id !== id));
              setSlModalOpen(false);
              setEditingSl(null);
              if (householdId && id.includes('-')) await supabase.from('savings_loans').delete().eq('id', id);
            }}
          />
        )}

        {installmentTarget && (
          <InstallmentModal
            item={installmentTarget}
            netBalance={netBalance}
            onClose={() => setInstallmentTarget(null)}
            onConfirm={(amount, deductFromMain, method) =>
              handleAddInstallment(installmentTarget, amount, deductFromMain, method)
            }
          />
        )}
      </AnimatePresence>
        <motion.button
          whileTap={FAMILYHUB_MOTION.pressTap}
          animate={{ rotate: fabOpen ? 45 : 0 }}
          onClick={() => setFabOpen((o) => !o)}
          className="w-12 h-12 rounded-full bg-[#0F5132] hover:bg-[#0B3D26] text-white shadow-lg shadow-emerald-950/30 flex items-center justify-center cursor-pointer"
        >
          <Plus className="w-6 h-6" />
        </motion.button>
      </div>
      )}

      {/* MOBILE FLOATING BOTTOM DOCK */}
      <nav className="lg:hidden fixed left-4 right-4 bottom-4 h-16 rounded-[28px] bg-white/95 dark:bg-[#0F1629]/85 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-2xl grid grid-cols-5 p-1.5 z-40">
        {dockItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-[22px] text-[10px] font-semibold cursor-pointer transition-colors ${
                active ? 'text-white' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="dock-pill"
                  transition={FAMILYHUB_MOTION.dockPill}
                  className="absolute inset-0 rounded-[22px] bg-[#0F5132] dark:bg-emerald-500"
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* MODALS */}
      <AnimatePresence>
        {showAddTx && (
          <TransactionModal
            members={members}
            categories={categories}
            defaultMemberId={currentMember?.id}
            initialTx={editingTx}
            onClose={() => {
              setShowAddTx(false);
              setEditingTx(null);
            }}
            onSave={handleSaveTx}
            onDelete={handleDeleteTx}
            onOpenCategories={() => setCategoryModalOpen(true)}
          />
        )}

        {categoryModalOpen && (
          <CategoryModal
            categories={categories}
            onClose={() => setCategoryModalOpen(false)}
            onSaveCategories={async (updated) => {
              setCategories(updated);
              if (householdId) {
                await supabase.from('finance_categories').delete().eq('household_id', householdId);
                await supabase.from('finance_categories').insert(
                  updated.map((c) => ({ household_id: householdId, name: c.name, color: c.color }))
                );
              }
            }}
          />
        )}

        {viewingMember && (
          <MemberProfileModal
            member={viewingMember}
            transactions={transactions}
            onClose={() => setViewingMember(null)}
            onEdit={() => {
              const target = viewingMember;
              setViewingMember(null);
              setEditingMember(target);
              setMemberModalOpen(true);
            }}
            onOpenMedical={() => {
              setViewingMember(null);
              setActiveTab('medical');
            }}
          />
        )}

        {memberModalOpen && (
          <MemberModal
            member={editingMember}
            members={members}
            onClose={() => {
              setMemberModalOpen(false);
              setEditingMember(null);
            }}
            onSave={handleSaveMember}
            onDelete={handleDeleteMember}
          />
        )}

        {householdModalOpen && (
          <HouseholdModal
            household={household}
            onClose={() => setHouseholdModalOpen(false)}
            onSave={async (info) => {
              setHousehold(info);
              setHouseholdModalOpen(false);
              recordActivity('household', `Updated household: ${info.name} (${info.location})`);
              if (householdId) {
                await supabase.from('households').update({ name: info.name, location: info.location }).eq('id', householdId);
              }
            }}
          />
        )}

        {editingChecklistItem && (
          <ChecklistModal
            item={editingChecklistItem}
            members={members}
            onClose={() => setEditingChecklistItem(null)}
            onSave={async (updated) => {
              setChecklists((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
              setEditingChecklistItem(null);
              if (householdId && updated.dbId) {
                await supabase
                  .from('checklists')
                  .update({ title: updated.title, category: updated.category, price: updated.price })
                  .eq('id', updated.dbId);
              }
            }}
            onDelete={async (id) => {
              const target = checklists.find((c) => c.id === id);
              setChecklists((prev) => prev.filter((c) => c.id !== id));
              setEditingChecklistItem(null);
              if (householdId && target?.dbId) {
                await supabase.from('checklists').delete().eq('id', target.dbId);
              }
            }}
          />
        )}
        {balanceModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const desiredNet = Number(balanceInput);
                if (Number.isNaN(desiredNet)) return;
                const newOpening = desiredNet - totalIncome + totalExpense;
                setHousehold((prev) => ({ ...prev, openingBalance: newOpening }));
                setBalanceModalOpen(false);
                recordActivity('finance', `Updated Main Balance to ${formatBDT(desiredNet)}`);
                if (householdId) {
                  await supabase.from('households').update({ opening_balance: newOpening }).eq('id', householdId);
                }
              }}
              className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-display text-base font-bold">Edit Main Balance (৳ BDT)</h3>
                <button type="button" onClick={() => setBalanceModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <p className="text-xs text-slate-500">
                Enter your current actual family balance. Future income & expenses will add/subtract from this.
              </p>
              <input
                required
                type="number"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-base font-bold outline-none"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#2ECC71] text-white text-sm font-bold cursor-pointer">
                Update Main Balance
              </button>
            </form>
          </motion.div>
        )}

        {slModalOpen && (
          <SavingsLoanModal
            item={editingSl}
            onClose={() => {
              setSlModalOpen(false);
              setEditingSl(null);
            }}
            onSave={async (saved) => {
              const isUpdate = savingsLoans.some((s) => s.id === saved.id);
              setSavingsLoans((prev) => (isUpdate ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved]));
              setSlModalOpen(false);
              setEditingSl(null);
              if (householdId) {
                const payload = {
                  household_id: householdId,
                  kind: saved.kind,
                  title: saved.title,
                  institution: saved.institution,
                  target_amount: saved.targetAmount,
                  current_amount: saved.currentAmount,
                  due_date: saved.dueDate,
                };
                if (isUpdate && saved.id.includes('-')) {
                  await supabase.from('savings_loans').update(payload).eq('id', saved.id);
                } else {
                  const { data } = await supabase.from('savings_loans').insert(payload).select('id').single();
                  if (data?.id) setSavingsLoans((prev) => prev.map((s) => (s.id === saved.id ? { ...s, id: data.id } : s)));
                }
              }
            }}
            onDelete={async (id) => {
              setSavingsLoans((prev) => prev.filter((s) => s.id !== id));
              setSlModalOpen(false);
              setEditingSl(null);
              if (householdId && id.includes('-')) await supabase.from('savings_loans').delete().eq('id', id);
            }}
          />
        )}

        {installmentTarget && (
          <InstallmentModal
            item={installmentTarget}
            netBalance={netBalance}
            onClose={() => setInstallmentTarget(null)}
            onConfirm={(amount, deductFromMain, method) =>
              handleAddInstallment(installmentTarget, amount, deductFromMain, method)
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}
