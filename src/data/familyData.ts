import { AvatarKey } from '../components/PortraitAvatar';

export interface FamilyMember {
  id: string;
  key: AvatarKey;
  name: string;
  bnName: string;
  relation: string;
  birthYear: number;
  occupation: string;
  location: string;
  bloodGroup: string;
  phone: string;
  allergies?: string;
  doctor?: string;
  ringColor: string;
}

export interface Transaction {
  id: string;
  title: string;
  method: 'bKash' | 'City Bank' | 'Cash';
  date: string;
  amount: number;
  type: 'income' | 'expense';
  category: 'Household' | 'Medical' | 'Groceries' | 'Salary';
  member: 'Self' | 'Wife' | 'Parents';
}

export interface ChecklistItem {
  id: number;
  title: string;
  category: 'Household' | "Wife's List" | 'My List' | 'Medicine';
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
}

export const formatBDT = (amount: number): string => {
  return `৳ ${Math.abs(amount).toLocaleString('en-IN')}`;
};

export const FAMILY_MEMBERS: FamilyMember[] = [
  {
    id: '1',
    key: 'ziaul',
    name: 'Ziaul Hasan',
    bnName: 'জিয়াউল হাসান',
    relation: 'Self',
    birthYear: 1995,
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
    birthYear: 1999,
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
    birthYear: 1964,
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
    birthYear: 1970,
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
    birthYear: 2002,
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
    birthYear: 2023,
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
  { id: 't1', title: 'Shwapno Super Shop', method: 'bKash', date: 'Today, 4:15 PM', amount: 3450, type: 'expense', category: 'Groceries', member: 'Wife' },
  { id: 't2', title: 'Monthly Salary Credit', method: 'City Bank', date: 'Dec 1, 2026', amount: 115000, type: 'income', category: 'Salary', member: 'Self' },
  { id: 't3', title: 'Lazz Pharma — Abbu', method: 'Cash', date: 'Dec 5, 2026', amount: 2180, type: 'expense', category: 'Medical', member: 'Parents' },
  { id: 't4', title: 'DESCO Utility Bill', method: 'bKash', date: 'Dec 3, 2026', amount: 3120, type: 'expense', category: 'Household', member: 'Self' },
  { id: 't5', title: 'Freelance Consulting', method: 'City Bank', date: 'Dec 2, 2026', amount: 30000, type: 'income', category: 'Salary', member: 'Self' },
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
  },
];
