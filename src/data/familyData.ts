import { AvatarKey } from '../components/PortraitAvatar';

export interface FamilyMember {
  id: string;
  key: AvatarKey;
  name: string;
  bnName: string;
  relation: string;
  parentId?: string;
  birthday: string; // YYYY-MM-DD
  occupation: string;
  location: string;
  bloodGroup: string;
  phone: string;
  email?: string;
  photoUrl?: string;
  allergies?: string;
  doctor?: string;
  ringColor: string;
}

export interface HouseholdInfo {
  name: string;
  location: string;
  openingBalance?: number;
}

export interface SavingsLoanItem {
  id: string;
  kind: 'savings' | 'loan';
  title: string;
  institution: string;
  targetAmount: number;
  currentAmount: number;
  dueDate: string;
}

export interface ActivityLogItem {
  id: string;
  actorName: string;
  actorKey: AvatarKey;
  actionType: 'member' | 'finance' | 'checklist' | 'medical' | 'memory' | 'household';
  summary: string;
  createdAt: string;
}

export const formatRelativeTime = (iso: string): string => {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
};

export interface FinanceCategory {
  id: string;
  name: string;
  color: string;
}

export interface Transaction {
  id: string;
  title: string;
  method: 'bKash' | 'Bank' | 'Cash' | 'Nagad';
  date: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  memberIds: string[]; // 1 or more family member IDs
}

export interface ChecklistItem {
  id: number;
  dbId?: string;
  title: string;
  category: string; // 'Household' or FamilyMember name
  price: number;
  done: boolean;
}

export interface MemoryItem {
  id: string;
  title: string;
  bnTitle: string;
  location: string;
  date: string;
  photosCount: number;
  tag: 'Eid 2026' | 'Birthdays' | 'Trips';
  featured?: boolean;
  accent: string;
  memberKey: AvatarKey;
  imageUrl?: string;
  memberIds?: string[];
}

export interface MedicineSlot {
  label: 'Morning' | 'Afternoon' | 'Night';
  enabled: boolean;
  time: string; // HH:mm
  dose: number; // 1, 2, 3...
}

export interface MedicineItem {
  id: string;
  memberId: string;
  name: string;
  note: string;
  slots?: MedicineSlot[];
  time?: string; // legacy fallback
}

export interface CheckupItem {
  id: string;
  memberId: string;
  title: string;
  hospital: string;
  doctor: string;
  dateTime: string;
}

export interface MedicalReportItem {
  id: string;
  memberId: string;
  title: string;
  fileType: 'PDF' | 'IMG';
  date: string;
  fileName?: string;
  fileDataUrl?: string;
}

export const formatBDT = (amount: number): string => {
  return `৳ ${Math.abs(amount).toLocaleString('en-IN')}`;
};

export const calculateAge = (birthday: string): number => {
  const dob = new Date(birthday);
  if (Number.isNaN(dob.getTime())) return 0;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return Math.max(0, age);
};

export const getNextBirthday = (members: FamilyMember[]): { member: FamilyMember; daysLeft: number; dateLabel: string } | null => {
  if (!members.length) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let best: { member: FamilyMember; daysLeft: number; dateLabel: string } | null = null;

  for (const m of members) {
    const parts = m.birthday.split('-').map(Number);
    if (parts.length !== 3) continue;
    const [, month, day] = parts;
    let next = new Date(today.getFullYear(), month - 1, day);
    if (next < today) next = new Date(today.getFullYear() + 1, month - 1, day);
    const daysLeft = Math.round((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const dateLabel = next.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (!best || daysLeft < best.daysLeft) {
      best = { member: m, daysLeft, dateLabel };
    }
  }
  return best;
};

export const getTimeGreeting = (date: Date, lang: 'en' | 'bn'): string => {
  const h = date.getHours();
  if (h < 12) return lang === 'en' ? 'Good Morning' : 'শুভ সকাল';
  if (h < 17) return lang === 'en' ? 'Good Afternoon' : 'শুভ অপরাহ্ন';
  return lang === 'en' ? 'Good Evening' : 'শুভ সন্ধ্যা';
};

export const formatLiveDate = (date: Date, lang: 'en' | 'bn'): string => {
  return date.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const getMemberFinanceStats = (memberId: string, transactions: Transaction[]) => {
  const tagged = transactions.filter((t) => t.memberIds.includes(memberId));
  const income = tagged
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount / Math.max(1, t.memberIds.length), 0);
  const expense = tagged
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount / Math.max(1, t.memberIds.length), 0);
  const sharedCount = tagged.filter((t) => t.memberIds.length > 1).length;
  return { income: Math.round(income * 100) / 100, expense: Math.round(expense * 100) / 100, tagged, sharedCount };
};

export const INITIAL_HOUSEHOLD: HouseholdInfo = {
  name: 'Rahman Household',
  location: 'Mirpur-10, Dhaka',
  openingBalance: 207950,
};

export const INITIAL_SAVINGS_LOANS: SavingsLoanItem[] = [
  { id: 'sl1', kind: 'savings', title: 'Family Emergency DPS', institution: 'City Bank', targetAmount: 500000, currentAmount: 185000, dueDate: 'Dec 2027' },
  { id: 'sl2', kind: 'loan', title: 'Home Appliance EMI', institution: 'bKash / Walton', targetAmount: 60000, currentAmount: 25000, dueDate: 'Jun 2027' },
];

export const INITIAL_CATEGORIES: FinanceCategory[] = [
  { id: 'c1', name: 'Household', color: '#0F5132' },
  { id: 'c2', name: 'Medical', color: '#EF4444' },
  { id: 'c3', name: 'Groceries', color: '#2ECC71' },
  { id: 'c4', name: 'Salary', color: '#0EA5E9' },
  { id: 'c5', name: 'Utilities', color: '#F59E0B' },
];

export const FAMILY_MEMBERS: FamilyMember[] = [
  {
    id: '1',
    key: 'ziaul',
    name: 'Ziaul Hasan',
    bnName: 'জিয়াউল হাসান',
    relation: 'Self',
    birthday: '1995-05-14',
    occupation: 'Software Architect',
    location: 'Mirpur-10, Dhaka',
    bloodGroup: 'O+',
    phone: '+880 1711-000101',
    allergies: 'None',
    doctor: 'Dr. Ashfaqur Rahman',
    ringColor: '#2ECC71',
  },
  {
    id: '2',
    key: 'nusrat',
    name: 'Nusrat Jahan',
    bnName: 'নুসরাত জাহান',
    relation: 'Wife',
    birthday: '1999-12-12',
    occupation: 'UX Designer',
    location: 'Mirpur-10, Dhaka',
    bloodGroup: 'B+',
    phone: '+880 1711-000102',
    allergies: 'Dust',
    doctor: 'Dr. Farhana Yasmin',
    ringColor: '#F59E0B',
  },
  {
    id: '3',
    key: 'abbu',
    name: 'Abdur Rahman',
    bnName: 'আবদুর রহমান',
    relation: 'Father',
    birthday: '1964-03-20',
    occupation: 'Retd. Govt Officer',
    location: 'Dhanmondi, Dhaka',
    bloodGroup: 'A+',
    phone: '+880 1711-000103',
    allergies: 'Penicillin, Sulfa',
    doctor: 'Dr. Kamal Uddin (Cardiology)',
    ringColor: '#EF4444',
  },
  {
    id: '4',
    key: 'ammu',
    name: 'Salma Begum',
    bnName: 'সালমা বেগম',
    relation: 'Mother',
    birthday: '1970-08-08',
    occupation: 'Homemaker',
    location: 'Dhanmondi, Dhaka',
    bloodGroup: 'O+',
    phone: '+880 1711-000104',
    allergies: 'None',
    doctor: 'Dr. Tasnim Ara',
    ringColor: '#2ECC71',
  },
  {
    id: '5',
    key: 'rayan',
    name: 'Rayan Hasan',
    bnName: 'রায়ান হাসান',
    relation: 'Brother',
    birthday: '2002-01-19',
    occupation: 'Civil Engineer',
    location: 'Uttara, Dhaka',
    bloodGroup: 'O+',
    phone: '+880 1711-000105',
    allergies: 'None',
    doctor: 'Dr. Ashfaqur Rahman',
    ringColor: '#0EA5E9',
  },
  {
    id: '6',
    key: 'ayaan',
    name: 'Ayaan Hasan',
    bnName: 'আয়ান হাসান',
    relation: 'Son',
    birthday: '2023-11-18',
    occupation: 'Toddler',
    location: 'Mirpur-10, Dhaka',
    bloodGroup: 'O+',
    phone: '+880 1711-000101',
    allergies: 'None',
    doctor: 'Dr. Mahbubul Alam (Pediatrics)',
    ringColor: '#F59E0B',
  },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: 't1', title: 'Shwapno Super Shop', method: 'bKash', date: 'Dec 6, 2026', amount: 3450, type: 'expense', category: 'Groceries', memberIds: ['1', '2'] },
  { id: 't2', title: 'Monthly Salary Credit', method: 'Bank', date: 'Dec 1, 2026', amount: 115000, type: 'income', category: 'Salary', memberIds: ['1'] },
  { id: 't3', title: 'Lazz Pharma — Abbu', method: 'Cash', date: 'Dec 5, 2026', amount: 2180, type: 'expense', category: 'Medical', memberIds: ['3', '4'] },
  { id: 't4', title: 'DESCO Utility Bill', method: 'bKash', date: 'Dec 3, 2026', amount: 3120, type: 'expense', category: 'Utilities', memberIds: ['1'] },
  { id: 't5', title: 'UX Design Retainer', method: 'Bank', date: 'Dec 2, 2026', amount: 30000, type: 'income', category: 'Salary', memberIds: ['2'] },
];

export const INITIAL_CHECKLISTS: ChecklistItem[] = [
  { id: 1, title: 'Aarong Milk & Fresh Yogurt', category: 'Household', price: 850, done: false },
  { id: 2, title: 'Abbu Blood Pressure Meds (30d)', category: 'Medicine', price: 2180, done: false },
  { id: 3, title: 'DESCO Electricity Bill (Mirpur)', category: 'My List', price: 3120, done: false },
  { id: 4, title: 'Baby Diapers (Ayaan)', category: "Wife's List", price: 1450, done: true },
];

export const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: 'm1',
    title: "Ayaan's 3rd Birthday Celebration",
    bnTitle: 'আয়ানের ৩য় জন্মদিন উদযাপন',
    location: 'Mirpur-10 Home',
    date: 'Nov 18, 2026',
    photosCount: 24,
    tag: 'Birthdays',
    featured: true,
    accent: '#0F5132',
    memberKey: 'ayaan',
    memberIds: ['1', '2', '6'],
  },
  {
    id: 'm2',
    title: "Cox's Bazar Family Retreat",
    bnTitle: 'কক্সবাজার পারিবারিক ভ্রমণ',
    location: "Cox's Bazar",
    date: 'Oct 14, 2026',
    photosCount: 48,
    tag: 'Trips',
    accent: '#2ECC71',
    memberKey: 'ziaul',
    memberIds: ['1', '2', '5', '6'],
  },
  {
    id: 'm3',
    title: 'Eid-ul-Fitr Family Dinner',
    bnTitle: 'ঈদুল ফিতরের পারিবারিক ডিনার',
    location: 'Dhanmondi, Dhaka',
    date: 'Mar 31, 2026',
    photosCount: 32,
    tag: 'Eid 2026',
    accent: '#F59E0B',
    memberKey: 'ammu',
    memberIds: ['1', '2', '3', '4', '5', '6'],
  },
];

export const INITIAL_MEDICINES: MedicineItem[] = [
  {
    id: 'med1',
    memberId: '3',
    name: 'Amlodipine 5mg',
    note: 'After Meal',
    slots: [
      { label: 'Morning', enabled: true, time: '08:30', dose: 1 },
      { label: 'Afternoon', enabled: false, time: '14:00', dose: 1 },
      { label: 'Night', enabled: false, time: '22:00', dose: 1 },
    ],
  },
  {
    id: 'med2',
    memberId: '3',
    name: 'Metformin 500mg',
    note: 'After Meal',
    slots: [
      { label: 'Morning', enabled: true, time: '08:30', dose: 1 },
      { label: 'Afternoon', enabled: false, time: '14:00', dose: 1 },
      { label: 'Night', enabled: true, time: '21:30', dose: 1 },
    ],
  },
  {
    id: 'med3',
    memberId: '3',
    name: 'Napa Extra',
    note: 'If Fever / Pain',
    slots: [
      { label: 'Morning', enabled: true, time: '08:00', dose: 2 },
      { label: 'Afternoon', enabled: true, time: '14:00', dose: 2 },
      { label: 'Night', enabled: true, time: '22:00', dose: 2 },
    ],
  },
  {
    id: 'med4',
    memberId: '4',
    name: 'Calcium + Vitamin D3',
    note: 'After Lunch',
    slots: [
      { label: 'Morning', enabled: false, time: '08:30', dose: 1 },
      { label: 'Afternoon', enabled: true, time: '14:00', dose: 1 },
      { label: 'Night', enabled: false, time: '22:00', dose: 1 },
    ],
  },
];

export const INITIAL_CHECKUPS: CheckupItem[] = [
  { id: 'chk1', memberId: '3', title: 'Cardiology Follow-up', hospital: 'Square Hospital', doctor: 'Dr. Kamal Uddin', dateTime: 'Tomorrow, 6:30 PM' },
  { id: 'chk2', memberId: '6', title: 'Pediatric Wellness Check', hospital: 'Evercare Dhaka', doctor: 'Dr. Mahbubul Alam', dateTime: 'Dec 15, 11:00 AM' },
];

export const INITIAL_REPORTS: MedicalReportItem[] = [
  { id: 'rep1', memberId: '3', title: 'Lipid Profile.pdf', fileType: 'PDF', date: 'Nov 28, 2026', fileName: 'Lipid Profile.pdf' },
  { id: 'rep2', memberId: '3', title: 'ECG_Report.jpg', fileType: 'IMG', date: 'Nov 14, 2026', fileName: 'ECG_Report.jpg' },
];
