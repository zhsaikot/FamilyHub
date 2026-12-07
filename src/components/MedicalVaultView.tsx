import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, Pill, Calendar, FileText, Plus, Pencil, Trash2, X, Upload, ExternalLink } from 'lucide-react';
import { FamilyMember, MedicineItem, MedicineSlot, CheckupItem, MedicalReportItem } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';
import { FAMILYHUB_MOTION } from '../motion/presets';

interface MedicalVaultViewProps {
  members: FamilyMember[];
  medicines: MedicineItem[];
  checkups: CheckupItem[];
  reports: MedicalReportItem[];
  onSaveMed: (item: MedicineItem) => void;
  onDeleteMed: (id: string) => void;
  onSaveCheckup: (item: CheckupItem) => void;
  onDeleteCheckup: (id: string) => void;
  onSaveReport: (item: MedicalReportItem) => void;
  onDeleteReport: (id: string) => void;
}

function compressReportImage(file: File, maxDim = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas error'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const MedicalVaultView: React.FC<MedicalVaultViewProps> = ({
  members,
  medicines,
  checkups,
  reports,
  onSaveMed,
  onDeleteMed,
  onSaveCheckup,
  onDeleteCheckup,
  onSaveReport,
  onDeleteReport,
}) => {
  const [selectedId, setSelectedId] = useState(members[2]?.id || members[0]?.id || '1');
  const [tab, setTab] = useState<'meds' | 'checkups' | 'reports'>('meds');

  const DEFAULT_SLOTS: MedicineSlot[] = [
    { label: 'Morning', enabled: true, time: '08:30', dose: 1 },
    { label: 'Afternoon', enabled: false, time: '14:00', dose: 1 },
    { label: 'Night', enabled: true, time: '21:30', dose: 1 },
  ];

  // Modals state
  const [medModal, setMedModal] = useState<{ open: boolean; item: MedicineItem | null }>({ open: false, item: null });
  const [medName, setMedName] = useState('');
  const [medNote, setMedNote] = useState('');
  const [medSlots, setMedSlots] = useState<MedicineSlot[]>(DEFAULT_SLOTS);

  const [chkModal, setChkModal] = useState<{ open: boolean; item: CheckupItem | null }>({ open: false, item: null });
  const [chkTitle, setChkTitle] = useState('');
  const [chkHospital, setChkHospital] = useState('');
  const [chkDoctor, setChkDoctor] = useState('');
  const [chkDate, setChkDate] = useState('2026-12-20');
  const [chkTime, setChkTime] = useState('17:00');

  const [repModal, setRepModal] = useState<{ open: boolean; item: MedicalReportItem | null }>({ open: false, item: null });
  const [repTitle, setRepTitle] = useState('');
  const [repDate, setRepDate] = useState('');
  const [repType, setRepType] = useState<'PDF' | 'IMG'>('PDF');
  const [repFileName, setRepFileName] = useState('');
  const [repDataUrl, setRepDataUrl] = useState<string | undefined>(undefined);
  const [uploadError, setUploadError] = useState('');
  const reportFileRef = useRef<HTMLInputElement>(null);

  const [viewingReport, setViewingReport] = useState<MedicalReportItem | null>(null);

  const member = members.find((m) => m.id === selectedId) || members[0];
  if (!member) return null;

  const memberMeds = medicines.filter((m) => m.memberId === member.id);
  const memberCheckups = checkups.filter((c) => c.memberId === member.id);
  const memberReports = reports.filter((r) => r.memberId === member.id);

  // Open helpers
  const formatTime12 = (hhmm: string) => {
    const [hStr, mStr] = hhmm.split(':');
    const h = Number(hStr);
    if (Number.isNaN(h)) return hhmm;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${mStr || '00'} ${ampm}`;
  };

  const openMedModal = (item: MedicineItem | null) => {
    setMedName(item?.name || '');
    setMedNote(item?.note || 'After Meal');
    setMedSlots(item?.slots ? item.slots.map((s) => ({ ...s })) : DEFAULT_SLOTS.map((s) => ({ ...s })));
    setMedModal({ open: true, item });
  };

  const applyPreset = (m: number, a: number, n: number) => {
    setMedSlots((prev) => [
      { ...prev[0], enabled: m > 0, dose: Math.max(1, m) },
      { ...prev[1], enabled: a > 0, dose: Math.max(1, a) },
      { ...prev[2], enabled: n > 0, dose: Math.max(1, n) },
    ]);
  };

  const getPatternString = (slots?: MedicineSlot[]) => {
    if (!slots || slots.length < 3) return '1 + 0 + 0';
    return slots.map((s) => (s.enabled ? s.dose : 0)).join(' + ');
  };

  const openChkModal = (item: CheckupItem | null) => {
    setChkTitle(item?.title || '');
    setChkHospital(item?.hospital || '');
    setChkDoctor(item?.doctor || member.doctor || '');
    setChkDate(new Date().toISOString().slice(0, 10));
    setChkTime('18:30');
    setChkModal({ open: true, item });
  };

  const openRepModal = (item: MedicalReportItem | null) => {
    setRepTitle(item?.title || '');
    setRepDate(new Date().toISOString().slice(0, 10));
    setRepType(item?.fileType || 'PDF');
    setRepFileName(item?.fileName || '');
    setRepDataUrl(item?.fileDataUrl);
    setUploadError('');
    setRepModal({ open: true, item });
  };

  const handleReportUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    setRepType(isPdf ? 'PDF' : 'IMG');
    setRepFileName(file.name);
    if (!repTitle.trim()) setRepTitle(file.name);

    try {
      if (isPdf) {
        if (file.size > 2 * 1024 * 1024) {
          setUploadError('PDF must be under 2 MB for offline browser storage.');
          return;
        }
        const url = await readFileAsDataUrl(file);
        setRepDataUrl(url);
      } else {
        const url = await compressReportImage(file);
        setRepDataUrl(url);
      }
    } catch {
      setUploadError('Could not read this file.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Member Avatar Selector */}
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

      {/* Pinned Emergency Card */}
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

      {/* Sub Tabs + Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {[
            { id: 'meds', label: `Meds (${memberMeds.length})`, icon: Pill },
            { id: 'checkups', label: `Checkups (${memberCheckups.length})`, icon: Calendar },
            { id: 'reports', label: `Reports (${memberReports.length})`, icon: FileText },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as 'meds' | 'checkups' | 'reports')}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-all ${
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

        <button
          onClick={() => {
            if (tab === 'meds') openMedModal(null);
            else if (tab === 'checkups') openChkModal(null);
            else openRepModal(null);
          }}
          className="px-3.5 py-1.5 rounded-full bg-[#2ECC71] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          {tab === 'meds' ? 'Add Med' : tab === 'checkups' ? 'Schedule' : 'Upload Report'}
        </button>
      </div>

      {/* DAILY MEDS */}
      {tab === 'meds' && (
        <div className="space-y-2.5">
          {memberMeds.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-6 text-center text-xs text-slate-500">
              No daily medicines added for {member.name.split(' ')[0]} yet.
            </div>
          ) : (
            memberMeds.map((med) => {
              const slots = med.slots || [{ label: 'Morning' as const, enabled: true, time: '08:30', dose: 1 }];
              const activeSlots = slots.filter((s) => s.enabled);
              return (
                <div
                  key={med.id}
                  className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3.5 emerald-card-shadow space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{med.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#0F5132]/10 dark:bg-emerald-500/20 text-[#0F5132] dark:text-emerald-300 text-[10px] font-bold shrink-0 tabular-nums">
                          {getPatternString(med.slots)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{med.note}</div>
                    </div>
                    <button
                      onClick={() => openMedModal(med)}
                      className="w-7 h-7 rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSlots.map((s) => (
                      <span
                        key={s.label}
                        className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-300 text-[11px] font-semibold tabular-nums"
                      >
                        {s.label} · {formatTime12(s.time)} ({s.dose}×)
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SCHEDULED CHECKUPS */}
      {tab === 'checkups' && (
        <div className="space-y-2.5">
          {memberCheckups.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-6 text-center text-xs text-slate-500">
              No checkups scheduled for {member.name.split(' ')[0]}.
            </div>
          ) : (
            memberCheckups.map((chk) => (
              <div
                key={chk.id}
                className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between gap-3 emerald-card-shadow"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {chk.title} · {chk.hospital}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {chk.dateTime} · {chk.doctor}
                  </div>
                </div>
                <button
                  onClick={() => openChkModal(chk)}
                  className="w-7 h-7 rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* REPORTS (PDF / IMAGE) */}
      {tab === 'reports' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {memberReports.length === 0 ? (
            <div className="sm:col-span-2 rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-6 text-center text-xs text-slate-500">
              No PDF or Image reports uploaded for {member.name.split(' ')[0]} yet.
            </div>
          ) : (
            memberReports.map((r) => (
              <div
                key={r.id}
                onClick={() => setViewingReport(r)}
                className="rounded-2xl bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3.5 emerald-card-shadow cursor-pointer hover:border-[#2ECC71]/60 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      r.fileType === 'PDF'
                        ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'bg-emerald-50 dark:bg-emerald-500/15 text-[#0F5132] dark:text-emerald-400'
                    }`}
                  >
                    {r.fileType}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openRepModal(r);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                {r.fileType === 'IMG' && r.fileDataUrl && (
                  <img src={r.fileDataUrl} alt={r.title} className="mt-2 h-24 w-full object-cover rounded-xl" />
                )}
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-2 truncate">{r.title}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center justify-between">
                  <span>{r.date}</span>
                  {r.fileDataUrl && <span className="text-[#0F5132] dark:text-emerald-400 font-semibold">Tap to view</span>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MEDICINE MODAL */}
      <AnimatePresence>
        {medModal.open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!medName.trim()) return;
                onSaveMed({
                  id: medModal.item?.id || `med_${Date.now()}`,
                  memberId: member.id,
                  name: medName.trim(),
                  note: medNote.trim() || 'After Meal',
                  slots: medSlots,
                });
                setMedModal({ open: false, item: null });
              }}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h4 className="font-display text-sm font-bold">{medModal.item ? 'Edit Medicine' : `Add Medicine · ${member.name.split(' ')[0]}`}</h4>
                <button type="button" onClick={() => setMedModal({ open: false, item: null })} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <input required value={medName} onChange={(e) => setMedName(e.target.value)} placeholder="Medicine name (e.g. Napa 500mg)" className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />
              <input value={medNote} onChange={(e) => setMedNote(e.target.value)} placeholder="Note (e.g. After Meal / Before Meal)" className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />

              {/* Quick Schedule Presets */}
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1.5">Quick Schedule Presets</label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '1+0+1 (2×)', vals: [1, 0, 1] as const },
                    { label: '1+1+1 (3×)', vals: [1, 1, 1] as const },
                    { label: '1+0+0 (Morning)', vals: [1, 0, 0] as const },
                    { label: '0+0+1 (Night)', vals: [0, 0, 1] as const },
                    { label: '2+0+2', vals: [2, 0, 2] as const },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => applyPreset(p.vals[0], p.vals[1], p.vals[2])}
                      className="px-2.5 py-1 rounded-full bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-[11px] font-semibold hover:border-[#2ECC71] cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3 Time Slots with Time Picker + Dose Count */}
              <div className="space-y-2">
                {medSlots.map((slot, idx) => (
                  <div
                    key={slot.label}
                    className={`rounded-xl border p-2.5 flex items-center gap-2 transition-opacity ${
                      slot.enabled
                        ? 'bg-[#F6F8F7] dark:bg-[#0F1629] border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-slate-50 dark:bg-[#090D18] border-slate-200 dark:border-white/5 opacity-60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setMedSlots((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, enabled: !s.enabled } : s))
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer w-20 text-left ${
                        slot.enabled ? 'bg-[#0F5132] text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {slot.label}
                    </button>

                    <input
                      type="time"
                      disabled={!slot.enabled}
                      value={slot.time}
                      onChange={(e) =>
                        setMedSlots((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, time: e.target.value } : s))
                        )
                      }
                      className="flex-1 px-2 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 text-xs outline-none"
                    />

                    {/* Dose Count Stepper */}
                    <div className="flex items-center gap-1 bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 rounded-lg px-1.5 py-1">
                      <button
                        type="button"
                        disabled={!slot.enabled}
                        onClick={() =>
                          setMedSlots((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, dose: Math.max(1, s.dose - 1) } : s))
                          )
                        }
                        className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                      >
                        −
                      </button>
                      <span className="text-xs font-bold w-8 text-center tabular-nums">{slot.dose}×</span>
                      <button
                        type="button"
                        disabled={!slot.enabled}
                        onClick={() =>
                          setMedSlots((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, dose: Math.min(10, s.dose + 1) } : s))
                          )
                        }
                        className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                {medModal.item && (
                  <button type="button" onClick={() => { onDeleteMed(medModal.item!.id); setMedModal({ open: false, item: null }); }} className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#2ECC71] text-white text-xs font-bold cursor-pointer">Save</button>
              </div>
            </form>
          </motion.div>
        )}

        {/* CHECKUP MODAL */}
        {chkModal.open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chkTitle.trim()) return;
                const dateFormatted = new Date(`${chkDate}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                onSaveCheckup({
                  id: chkModal.item?.id || `chk_${Date.now()}`,
                  memberId: member.id,
                  title: chkTitle.trim(),
                  hospital: chkHospital.trim() || 'Hospital',
                  doctor: chkDoctor.trim() || 'Doctor',
                  dateTime: `${dateFormatted}, ${formatTime12(chkTime)}`,
                });
                setChkModal({ open: false, item: null });
              }}
              className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h4 className="font-display text-sm font-bold">{chkModal.item ? 'Edit Checkup' : `Schedule Checkup · ${member.name.split(' ')[0]}`}</h4>
                <button type="button" onClick={() => setChkModal({ open: false, item: null })} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <input required value={chkTitle} onChange={(e) => setChkTitle(e.target.value)} placeholder="Checkup title (e.g. Eye Checkup)" className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />
              <input value={chkHospital} onChange={(e) => setChkHospital(e.target.value)} placeholder="Hospital / Clinic" className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />
              <input value={chkDoctor} onChange={(e) => setChkDoctor(e.target.value)} placeholder="Doctor name" className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-slate-500 block mb-1">Date</label>
                  <input type="date" value={chkDate} onChange={(e) => setChkDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500 block mb-1">Time</label>
                  <input type="time" value={chkTime} onChange={(e) => setChkTime(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                {chkModal.item && (
                  <button type="button" onClick={() => { onDeleteCheckup(chkModal.item!.id); setChkModal({ open: false, item: null }); }} className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#2ECC71] text-white text-xs font-bold cursor-pointer">Save</button>
              </div>
            </form>
          </motion.div>
        )}

        {/* REPORT UPLOAD / EDIT MODAL */}
        {repModal.open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!repTitle.trim()) return;
                onSaveReport({
                  id: repModal.item?.id || `rep_${Date.now()}`,
                  memberId: member.id,
                  title: repTitle.trim(),
                  fileType: repType,
                  date: repDate.trim() || 'Today',
                  fileName: repFileName || repTitle.trim(),
                  fileDataUrl: repDataUrl,
                });
                setRepModal({ open: false, item: null });
              }}
              className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h4 className="font-display text-sm font-bold">{repModal.item ? 'Edit Report' : `Upload Report · ${member.name.split(' ')[0]}`}</h4>
                <button type="button" onClick={() => setRepModal({ open: false, item: null })} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-dashed border-slate-300 dark:border-white/20 p-3 text-center">
                <input
                  ref={reportFileRef}
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={handleReportUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => reportFileRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-[#0F5132] dark:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Choose PDF or Image
                </button>
                {repFileName && <div className="text-[11px] text-slate-500 mt-1.5 truncate">{repFileName}</div>}
                {uploadError && <div className="text-[11px] text-rose-500 mt-1">{uploadError}</div>}
              </div>

              <input required value={repTitle} onChange={(e) => setRepTitle(e.target.value)} placeholder="Report title (e.g. Blood CBC.pdf)" className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <select value={repType} onChange={(e) => setRepType(e.target.value as 'PDF' | 'IMG')} className="px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none">
                  <option value="PDF">PDF</option>
                  <option value="IMG">Image</option>
                </select>
                <input type="date" value={repDate} onChange={(e) => setRepDate(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none" />
              </div>
              <div className="flex gap-2 pt-1">
                {repModal.item && (
                  <button type="button" onClick={() => { onDeleteReport(repModal.item!.id); setRepModal({ open: false, item: null }); }} className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#2ECC71] text-white text-xs font-bold cursor-pointer">Save Report</button>
              </div>
            </form>
          </motion.div>
        )}

        {/* REPORT VIEWER MODAL */}
        {viewingReport && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3 shadow-2xl">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-display text-sm font-bold">{viewingReport.title}</h4>
                  <p className="text-[11px] text-slate-500">{viewingReport.fileType} · {viewingReport.date}</p>
                </div>
                <button type="button" onClick={() => setViewingReport(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              {viewingReport.fileDataUrl ? (
                viewingReport.fileType === 'IMG' ? (
                  <img src={viewingReport.fileDataUrl} alt={viewingReport.title} className="w-full max-h-[60vh] object-contain rounded-xl bg-slate-100 dark:bg-slate-900" />
                ) : (
                  <div className="space-y-3">
                    <iframe src={viewingReport.fileDataUrl} title={viewingReport.title} className="w-full h-[55vh] rounded-xl border border-slate-200 dark:border-white/10" />
                    <a
                      href={viewingReport.fileDataUrl}
                      download={viewingReport.fileName || `${viewingReport.title}.pdf`}
                      className="w-full py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Download PDF
                    </a>
                  </div>
                )
              ) : (
                <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] p-6 text-center text-xs text-slate-500">
                  Sample report placeholder. Click Edit to upload an actual PDF or Image file.
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
