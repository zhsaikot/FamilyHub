import { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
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
  Transaction,
  ChecklistItem,
  MemoryItem,
  MedicineItem,
  CheckupItem,
  MedicalReportItem,
  SavingsLoanItem,
  ActivityLogItem,
} from '../data/familyData';

const BUCKET = 'familyhub-vault';
const STORAGE_PREFIX = 'storage://';

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, b64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] || 'application/octet-stream';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export function normalizeStoragePath(val?: string | null): string | undefined {
  if (!val) return undefined;
  if (val.startsWith(STORAGE_PREFIX)) return val;
  const marker = `/storage/v1/object/sign/${BUCKET}/`;
  const idx = val.indexOf(marker);
  if (idx !== -1) {
    const rest = val.slice(idx + marker.length).split('?')[0];
    return `${STORAGE_PREFIX}${decodeURIComponent(rest)}`;
  }
  return val;
}

export async function uploadDataUrlToVault(
  householdId: string,
  folder: 'avatars' | 'memories' | 'reports',
  dataUrlOrUrl: string | undefined,
  fileName = 'file'
): Promise<{ rawPath?: string; displayUrl?: string }> {
  if (!dataUrlOrUrl) return {};
  if (!dataUrlOrUrl.startsWith('data:')) {
    return { rawPath: normalizeStoragePath(dataUrlOrUrl), displayUrl: dataUrlOrUrl };
  }
  const blob = dataUrlToBlob(dataUrlOrUrl);
  const ext = blob.type.includes('pdf') ? 'pdf' : blob.type.includes('png') ? 'png' : 'jpg';
  const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${householdId}/${folder}/${Date.now()}_${cleanName}.${ext}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type,
    upsert: true,
  });
  if (error) {
    console.warn('Storage upload fallback:', error.message);
    return { rawPath: dataUrlOrUrl, displayUrl: dataUrlOrUrl };
  }
  const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return { rawPath: `${STORAGE_PREFIX}${path}`, displayUrl: signed?.signedUrl || dataUrlOrUrl };
}

export async function resolveVaultUrl(val?: string | null): Promise<string | undefined> {
  if (!val) return undefined;
  if (!val.startsWith(STORAGE_PREFIX)) return val;
  const path = val.slice(STORAGE_PREFIX.length);
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl;
}

export async function ensureHouseholdAndSeed(user: User): Promise<string> {
  // 1. Check if user owns or is a member of an existing household
  const { data: existingHouseholds } = await supabase.from('households').select('id').limit(1);
  if (existingHouseholds && existingHouseholds.length > 0) {
    return existingHouseholds[0].id as string;
  }

  // 2. Create first household for this user (client-generated UUID avoids INSERT...RETURNING RLS snapshot issue)
  const hid = crypto.randomUUID();
  const { error: hErr } = await supabase
    .from('households')
    .insert({ id: hid, name: INITIAL_HOUSEHOLD.name, location: INITIAL_HOUSEHOLD.location, owner_id: user.id });
  if (hErr) throw hErr;

  // 3. Seed members & capture oldId -> newUuid map
  const idMap: Record<string, string> = {};
  const memberRows = FAMILY_MEMBERS.map((m, idx) => ({
    household_id: hid,
    avatar_key: m.key,
    name: idx === 0 && user.email ? user.email.split('@')[0] : m.name,
    relation: m.relation,
    birthday: m.birthday,
    occupation: m.occupation,
    location: m.location,
    blood_group: m.bloodGroup,
    phone: m.phone,
    email: idx === 0 ? user.email : null,
    allergies: m.allergies || 'None',
    doctor: m.doctor || '',
    ring_color: m.ringColor,
  }));

  const { data: insertedMembers } = await supabase.from('family_members').insert(memberRows).select('id');
  (insertedMembers || []).forEach((row, idx) => {
    idMap[FAMILY_MEMBERS[idx].id] = row.id as string;
  });

  // 4. Seed categories, transactions, checklists, memories, meds, checkups, reports
  await Promise.all([
    supabase.from('finance_categories').insert(
      INITIAL_CATEGORIES.map((c) => ({ household_id: hid, name: c.name, color: c.color }))
    ),
    supabase.from('transactions').insert(
      INITIAL_TRANSACTIONS.map((t) => ({
        household_id: hid,
        title: t.title,
        method: t.method,
        tx_date: t.date,
        amount: t.amount,
        type: t.type,
        category: t.category,
        member_ids: t.memberIds.map((old) => idMap[old]).filter(Boolean),
      }))
    ),
    supabase.from('checklists').insert(
      INITIAL_CHECKLISTS.map((c) => ({
        household_id: hid,
        title: c.title,
        category: c.category,
        price: c.price,
        done: c.done,
      }))
    ),
    supabase.from('memories').insert(
      INITIAL_MEMORIES.map((m) => ({
        household_id: hid,
        title: m.title,
        location: m.location,
        memory_date: m.date,
        photos_count: m.photosCount,
        tag: m.tag,
        featured: !!m.featured,
        accent: m.accent,
        member_key: m.memberKey,
        member_ids: (m.memberIds || []).map((old) => idMap[old]).filter(Boolean),
      }))
    ),
    supabase.from('medicines').insert(
      INITIAL_MEDICINES.map((med) => ({
        household_id: hid,
        member_id: idMap[med.memberId] || Object.values(idMap)[0],
        name: med.name,
        note: med.note,
        slots: med.slots || [],
      }))
    ),
    supabase.from('checkups').insert(
      INITIAL_CHECKUPS.map((chk) => ({
        household_id: hid,
        member_id: idMap[chk.memberId] || Object.values(idMap)[0],
        title: chk.title,
        hospital: chk.hospital,
        doctor: chk.doctor,
        date_time: chk.dateTime,
      }))
    ),
    supabase.from('medical_reports').insert(
      INITIAL_REPORTS.map((r) => ({
        household_id: hid,
        member_id: idMap[r.memberId] || Object.values(idMap)[0],
        title: r.title,
        file_type: r.fileType,
        report_date: r.date,
        file_name: r.fileName || r.title,
      }))
    ),
    supabase.from('savings_loans').insert(
      INITIAL_SAVINGS_LOANS.map((sl) => ({
        household_id: hid,
        kind: sl.kind,
        title: sl.title,
        institution: sl.institution,
        target_amount: sl.targetAmount,
        current_amount: sl.currentAmount,
        due_date: sl.dueDate,
      }))
    ),
  ]);

  return hid;
}

export async function fetchHouseholdBundle(hid: string) {
  const [hRes, mRes, cRes, tRes, lRes, memRes, medRes, chkRes, repRes, slRes, actRes] = await Promise.all([
    supabase.from('households').select('*').eq('id', hid).single(),
    supabase.from('family_members').select('*').eq('household_id', hid).order('created_at', { ascending: true }),
    supabase.from('finance_categories').select('*').eq('household_id', hid).order('created_at', { ascending: true }),
    supabase.from('transactions').select('*').eq('household_id', hid).order('created_at', { ascending: false }),
    supabase.from('checklists').select('*').eq('household_id', hid).order('created_at', { ascending: false }),
    supabase.from('memories').select('*').eq('household_id', hid).order('created_at', { ascending: false }),
    supabase.from('medicines').select('*').eq('household_id', hid).order('created_at', { ascending: true }),
    supabase.from('checkups').select('*').eq('household_id', hid).order('created_at', { ascending: true }),
    supabase.from('medical_reports').select('*').eq('household_id', hid).order('created_at', { ascending: false }),
    supabase.from('savings_loans').select('*').eq('household_id', hid).order('created_at', { ascending: true }),
    supabase.from('activity_logs').select('*').eq('household_id', hid).order('created_at', { ascending: false }).limit(20),
  ]);

  const household: HouseholdInfo = hRes.data
    ? { name: hRes.data.name, location: hRes.data.location, openingBalance: Number(hRes.data.opening_balance ?? 207950) }
    : INITIAL_HOUSEHOLD;

  const members: FamilyMember[] = await Promise.all(
    (mRes.data || []).map(async (r) => ({
      id: r.id,
      key: r.avatar_key,
      name: r.name,
      bnName: r.name,
      relation: r.relation,
      parentId: r.parent_id || undefined,
      birthday: r.birthday,
      occupation: r.occupation,
      location: r.location,
      bloodGroup: r.blood_group,
      phone: r.phone,
      email: r.email || undefined,
      photoUrl: await resolveVaultUrl(r.photo_url),
      allergies: r.allergies,
      doctor: r.doctor,
      ringColor: r.ring_color,
    }))
  );

  const categories: FinanceCategory[] = (cRes.data || []).map((r) => ({
    id: r.id,
    name: r.name,
    color: r.color,
  }));

  const transactions: Transaction[] = (tRes.data || []).map((r) => ({
    id: r.id,
    title: r.title,
    method: r.method,
    date: r.tx_date,
    amount: Number(r.amount),
    type: r.type,
    category: r.category,
    memberIds: r.member_ids || [],
  }));

  const checklists: ChecklistItem[] = (lRes.data || []).map((r, idx) => ({
    id: idx + 1,
    dbId: r.id,
    title: r.title,
    category: r.category,
    price: Number(r.price),
    done: r.done,
  }));

  const memories: MemoryItem[] = await Promise.all(
    (memRes.data || []).map(async (r) => ({
      id: r.id,
      title: r.title,
      bnTitle: r.title,
      location: r.location,
      date: r.memory_date,
      photosCount: r.photos_count,
      tag: r.tag,
      featured: r.featured,
      accent: r.accent,
      memberKey: r.member_key,
      imageUrl: await resolveVaultUrl(r.image_url),
      memberIds: r.member_ids || [],
    }))
  );

  const medicines: MedicineItem[] = (medRes.data || []).map((r) => ({
    id: r.id,
    memberId: r.member_id,
    name: r.name,
    note: r.note,
    slots: r.slots,
  }));

  const checkups: CheckupItem[] = (chkRes.data || []).map((r) => ({
    id: r.id,
    memberId: r.member_id,
    title: r.title,
    hospital: r.hospital,
    doctor: r.doctor,
    dateTime: r.date_time,
  }));

  const reports: MedicalReportItem[] = await Promise.all(
    (repRes.data || []).map(async (r) => ({
      id: r.id,
      memberId: r.member_id,
      title: r.title,
      fileType: r.file_type,
      date: r.report_date,
      fileName: r.file_name,
      fileDataUrl: await resolveVaultUrl(r.file_data_url),
    }))
  );

  const savingsLoans: SavingsLoanItem[] = (slRes.data || []).map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    institution: r.institution,
    targetAmount: Number(r.target_amount),
    currentAmount: Number(r.current_amount),
    dueDate: r.due_date,
  }));

  const activityLogs: ActivityLogItem[] = (actRes.data || []).map((r) => ({
    id: r.id,
    actorName: r.actor_name,
    actorKey: r.actor_key,
    actionType: r.action_type,
    summary: r.summary,
    createdAt: r.created_at,
  }));

  return { household, members, categories, transactions, checklists, memories, medicines, checkups, reports, savingsLoans, activityLogs };
}

export async function logHouseholdActivity(
  householdId: string,
  actorName: string,
  actorKey: string,
  actionType: ActivityLogItem['actionType'],
  summary: string
) {
  await supabase.from('activity_logs').insert({
    household_id: householdId,
    actor_name: actorName,
    actor_key: actorKey,
    action_type: actionType,
    summary,
  });
}
