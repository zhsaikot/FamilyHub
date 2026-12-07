import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Sparkles, MapPin, Plus, Upload, X, Check, Pencil, Trash2 } from 'lucide-react';
import { FamilyMember, MemoryItem } from '../data/familyData';
import { PortraitAvatar } from './PortraitAvatar';
import { FAMILYHUB_MOTION } from '../motion/presets';

interface MemoriesViewProps {
  memories: MemoryItem[];
  members: FamilyMember[];
  onSaveMemory: (item: MemoryItem) => void;
  onDeleteMemory: (id: string) => void;
}

function compressMemoryImage(file: File, maxDim = 1024): Promise<string> {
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
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const MemoriesView: React.FC<MemoriesViewProps> = ({
  memories,
  members,
  onSaveMemory,
  onDeleteMemory,
}) => {
  const [tagFilter, setTagFilter] = useState<'All' | 'Eid 2026' | 'Birthdays' | 'Trips'>('All');
  const [memberFilter, setMemberFilter] = useState<string>('All');
  const tags: Array<'All' | 'Eid 2026' | 'Birthdays' | 'Trips'> = ['All', 'Eid 2026', 'Birthdays', 'Trips'];

  // Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MemoryItem | null>(null);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [dateInput, setDateInput] = useState('2026-12-07');
  const [tag, setTag] = useState<MemoryItem['tag']>('Trips');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(members[0] ? [members[0].id] : []);
  const fileRef = useRef<HTMLInputElement>(null);

  // Lightbox viewer
  const [viewing, setViewing] = useState<MemoryItem | null>(null);

  const filtered = memories.filter((m) => {
    const tagOk = tagFilter === 'All' || m.tag === tagFilter;
    const memberOk = memberFilter === 'All' || (m.memberIds || []).includes(memberFilter);
    return tagOk && memberOk;
  });

  const featured = filtered.find((m) => m.featured) || filtered[0];
  const rest = filtered.filter((m) => m.id !== featured?.id);

  const openModal = (item: MemoryItem | null) => {
    setEditing(item);
    setTitle(item?.title || '');
    setLocation(item?.location || 'Mirpur-10, Dhaka');
    setDateInput(new Date().toISOString().slice(0, 10));
    setTag(item?.tag || 'Trips');
    setImageUrl(item?.imageUrl || '');
    setSelectedMemberIds(item?.memberIds?.length ? item.memberIds : members[0] ? [members[0].id] : []);
    setModalOpen(true);
  };

  const toggleMember = (id: string) => {
    setSelectedMemberIds((prev) => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      return [...prev, id];
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressMemoryImage(file);
      setImageUrl(dataUrl);
      if (!title.trim()) setTitle(file.name.replace(/\.[^/.]+$/, ''));
    } catch {
      // ignore invalid file
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const formattedDate = new Date(`${dateInput}T00:00:00`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const firstMember = members.find((m) => selectedMemberIds.includes(m.id)) || members[0];
    onSaveMemory({
      id: editing?.id || `mem_${Date.now()}`,
      title: title.trim(),
      bnTitle: title.trim(),
      location: location.trim() || 'Dhaka',
      date: formattedDate,
      photosCount: editing?.photosCount || 1,
      tag,
      featured: editing?.featured,
      accent: editing?.accent || '#2ECC71',
      memberKey: firstMember?.key || 'ziaul',
      imageUrl: imageUrl.trim() || undefined,
      memberIds: selectedMemberIds,
    });
    setModalOpen(false);
    setEditing(null);
  };

  const renderTaggedAvatars = (ids?: string[], size = 24) => {
    const list = members.filter((m) => (ids || []).includes(m.id));
    return (
      <div className="flex -space-x-2">
        {list.slice(0, 4).map((m) => (
          <PortraitAvatar key={m.id} memberKey={m.key} photoUrl={m.photoUrl} size={size} ringColor="#FFFFFF" />
        ))}
        {list.length > 4 && (
          <span className="w-6 h-6 rounded-full bg-[#0F5132] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            +{list.length - 4}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Event Tag Filter + Add Button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tags.map((t) => (
            <button
              key={t}
              onClick={() => setTagFilter(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                tagFilter === t
                  ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                  : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
              }`}
            >
              {t === 'All' ? 'All Moments' : t}
            </button>
          ))}
        </div>
        <motion.button
          whileTap={FAMILYHUB_MOTION.pressTap}
          onClick={() => openModal(null)}
          className="shrink-0 px-3.5 py-1.5 rounded-full bg-[#2ECC71] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" /> Add Photo
        </motion.button>
      </div>

      {/* Member Filter Row */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setMemberFilter('All')}
          className={`px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer ${
            memberFilter === 'All'
              ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
              : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
          }`}
        >
          All Members
        </button>
        {members.map((m) => (
          <button
            key={m.id}
            onClick={() => setMemberFilter(m.id)}
            className={`pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              memberFilter === m.id
                ? 'bg-[#0F5132] dark:bg-emerald-500 text-white border-transparent'
                : 'bg-white dark:bg-[#0F1629] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
            }`}
          >
            <PortraitAvatar memberKey={m.key} photoUrl={m.photoUrl} size={18} ringColor="#2ECC71" />
            {m.name.split(' ')[0]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[22px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-8 text-center text-xs text-slate-500">
          No memories match this filter yet. Click <strong>+ Add Photo</strong> to upload one!
        </div>
      ) : (
        <>
          {featured && (
            <motion.div
              whileTap={FAMILYHUB_MOTION.pressTap}
              onClick={() => setViewing(featured)}
              className="rounded-[22px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-3 emerald-card-shadow cursor-pointer"
            >
              <div
                className="h-48 rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden bg-cover bg-center"
                style={
                  featured.imageUrl
                    ? { backgroundImage: `linear-gradient(to top, rgba(5,7,14,0.75), rgba(5,7,14,0.15)), url(${featured.imageUrl})` }
                    : { background: 'linear-gradient(135deg, #0F5132, #146C43, #2ECC71)' }
                }
              >
                <div className="flex items-center justify-between relative z-10">
                  <span className="px-2.5 py-1 rounded-full bg-[#F59E0B] text-white text-[10px] font-bold tracking-wide">
                    {featured.tag.toUpperCase()}
                  </span>
                  <div className="flex items-center gap-2">
                    {renderTaggedAvatars(featured.memberIds, 28)}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openModal(featured);
                      }}
                      className="w-7 h-7 rounded-full bg-black/35 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {!featured.imageUrl && (
                  <div className="flex items-center justify-center opacity-30">
                    <Camera className="w-12 h-12 text-white" />
                  </div>
                )}
                <div className="text-white text-[11px] font-medium flex items-center gap-1 relative z-10">
                  <MapPin className="w-3 h-3" /> {featured.location} · {featured.photosCount} Photos
                </div>
              </div>
              <div className="px-1 pt-3 pb-1">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {featured.title}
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
                onClick={() => setViewing(item)}
                className="rounded-[20px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-2.5 emerald-card-shadow cursor-pointer"
              >
                <div
                  className="h-28 rounded-xl flex items-center justify-center relative bg-cover bg-center overflow-hidden"
                  style={
                    item.imageUrl
                      ? { backgroundImage: `url(${item.imageUrl})` }
                      : { backgroundColor: `${item.accent}22` }
                  }
                >
                  {!item.imageUrl && <Camera className="w-7 h-7" style={{ color: item.accent }} />}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openModal(item);
                    }}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <div className="absolute right-2 bottom-2">
                    {renderTaggedAvatars(item.memberIds, 22)}
                  </div>
                </div>
                <div className="pt-2.5 px-1">
                  <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white truncate">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.date} · {item.photosCount} Photos
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      <div className="rounded-[20px] bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-4">
        <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#0F5132] dark:text-emerald-400">
          <Sparkles className="w-3.5 h-3.5" /> ON THIS DAY · 2 YEARS AGO
        </div>
        <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white mt-1.5">
          Moved into our Mirpur-10 Home
        </h4>
        <p className="text-xs text-[#0F5132] dark:text-emerald-300 mt-0.5">Dec 7, 2024 · FamilyHub</p>
      </div>

      {/* ADD / EDIT MEMORY MODAL */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.form
              initial={{ scale: 0.95, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 12 }}
              onSubmit={handleSubmit}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h4 className="font-display text-base font-bold">{editing ? 'Edit Memory' : 'Add Family Memory'}</h4>
                <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              {/* Upload OR Paste Image URL */}
              <div className="rounded-2xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-dashed border-slate-300 dark:border-white/20 p-3 space-y-2.5">
                {imageUrl && (
                  <img src={imageUrl} alt="Preview" className="w-full h-36 object-cover rounded-xl" />
                )}
                <div className="flex items-center gap-2">
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-[#0F5132] dark:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload Image
                  </button>
                  <input
                    value={imageUrl.startsWith('data:') ? '' : imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste Image URL (https://...)"
                    className="flex-1 bg-white dark:bg-[#111827] px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs outline-none"
                  />
                </div>
              </div>

              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Image Title (e.g. Evening at Hatirjheel)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
              />

              <div className="grid grid-cols-3 gap-2">
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location"
                  className="px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
                />
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="px-2.5 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
                />
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value as MemoryItem['tag'])}
                  className="px-2.5 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
                >
                  <option value="Trips">Trips</option>
                  <option value="Birthdays">Birthdays</option>
                  <option value="Eid 2026">Eid 2026</option>
                </select>
              </div>

              {/* Multi-select Members */}
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                  Who is in this memory? (1 or more)
                </label>
                <div className="flex flex-wrap gap-2">
                  {members.map((m) => {
                    const selected = selectedMemberIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMember(m.id)}
                        className={`pl-1.5 pr-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border cursor-pointer ${
                          selected
                            ? 'bg-emerald-50 dark:bg-emerald-500/20 border-[#2ECC71] text-[#0F5132] dark:text-emerald-300'
                            : 'bg-[#F6F8F7] dark:bg-[#0F1629] border-slate-200 dark:border-white/10 text-slate-500'
                        }`}
                      >
                        <PortraitAvatar memberKey={m.key} photoUrl={m.photoUrl} size={20} ringColor={selected ? '#2ECC71' : '#CBD5E1'} />
                        <span>{m.name.split(' ')[0]}</span>
                        {selected && <Check className="w-3 h-3 text-[#2ECC71]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                {editing && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteMemory(editing.id);
                      setModalOpen(false);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#2ECC71] text-white text-xs font-bold cursor-pointer">
                  Save Memory
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}

        {/* LIGHTBOX VIEWER */}
        {viewing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3 shadow-2xl">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-display text-base font-bold">{viewing.title}</h4>
                  <p className="text-xs text-slate-500">{viewing.location} · {viewing.date}</p>
                </div>
                <button type="button" onClick={() => setViewing(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              {viewing.imageUrl ? (
                <img src={viewing.imageUrl} alt={viewing.title} className="w-full max-h-[55vh] object-contain rounded-2xl bg-slate-100 dark:bg-slate-900" />
              ) : (
                <div className="h-44 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-xs text-slate-500">
                  No photo uploaded yet — click Edit to add an image or URL.
                </div>
              )}
              <div className="flex items-center justify-between pt-1">
                {renderTaggedAvatars(viewing.memberIds, 28)}
                <button
                  type="button"
                  onClick={() => {
                    const target = viewing;
                    setViewing(null);
                    openModal(target);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#0F5132] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Memory
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
