import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Trash2, Upload } from 'lucide-react';
import { FamilyMember } from '../data/familyData';
import { AvatarKey, PortraitAvatar } from './PortraitAvatar';

interface MemberModalProps {
  member: FamilyMember | null;
  members: FamilyMember[];
  onClose: () => void;
  onSave: (member: FamilyMember) => void;
  onDelete?: (id: string) => void;
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const AVATAR_KEYS: AvatarKey[] = ['ziaul', 'nusrat', 'abbu', 'ammu', 'rayan', 'ayaan'];

function resizeImageToDataUrl(file: File, maxDim = 256): Promise<string> {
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
        if (!ctx) return reject(new Error('Canvas unavailable'));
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

export const MemberModal: React.FC<MemberModalProps> = ({ member, members, onClose, onSave, onDelete }) => {
  const [name, setName] = useState(member?.name || '');
  const [relation, setRelation] = useState(member?.relation || 'Member');
  const [parentId, setParentId] = useState(member?.parentId || '');
  const [birthday, setBirthday] = useState(member?.birthday || '1998-01-01');
  const [bloodGroup, setBloodGroup] = useState(member?.bloodGroup || 'O+');
  const [occupation, setOccupation] = useState(member?.occupation || '');
  const [location, setLocation] = useState(member?.location || 'Mirpur-10, Dhaka');
  const [phone, setPhone] = useState(member?.phone || '+880 17');
  const [email, setEmail] = useState(member?.email || '');
  const [allergies, setAllergies] = useState(member?.allergies || 'None');
  const [doctor, setDoctor] = useState(member?.doctor || '');
  const [avatarKey, setAvatarKey] = useState<AvatarKey>(member?.key || 'rayan');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(member?.photoUrl);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await resizeImageToDataUrl(file);
      setPhotoUrl(compressed);
    } catch {
      // ignore invalid image
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: member?.id || String(Date.now()),
      key: avatarKey,
      name: name.trim(),
      bnName: name.trim(),
      relation: relation.trim() || 'Member',
      parentId: parentId || undefined,
      birthday,
      bloodGroup,
      occupation: occupation.trim() || 'Family Member',
      location: location.trim() || 'Dhaka',
      phone: phone.trim(),
      email: email.trim() || undefined,
      photoUrl,
      allergies: allergies.trim() || 'None',
      doctor: doctor.trim(),
      ringColor: member?.ringColor || '#2ECC71',
    });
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
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[24px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold">
            {member ? `Edit ${member.name}` : 'Add Family Member'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer p-1 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Picture Upload + Default Avatar Picker */}
        <div className="rounded-2xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 p-3 flex items-center gap-3.5">
          <PortraitAvatar memberKey={avatarKey} photoUrl={photoUrl} size={56} ringColor="#2ECC71" />
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold">Profile Picture</div>
            <div className="flex flex-wrap gap-2 mt-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-[#0F5132] dark:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3 h-3" /> Upload Photo
              </button>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoUrl(undefined)}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-semibold cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {!photoUrl && (
          <div>
            <label className="text-[11px] font-semibold text-slate-500 block mb-1.5">Or Pick Illustrated DP</label>
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {AVATAR_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAvatarKey(k)}
                  className={`rounded-full p-0.5 cursor-pointer transition-transform ${
                    avatarKey === k ? 'scale-110 ring-2 ring-[#2ECC71]' : 'opacity-65'
                  }`}
                >
                  <PortraitAvatar memberKey={k} size={38} ringColor={avatarKey === k ? '#0F5132' : '#CBD5E1'} />
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="text-[11px] font-semibold text-slate-500">Full Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tariq Hasan"
            className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Relation</label>
            <input
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              placeholder="Sister / Uncle"
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Birthday</label>
            <input
              type="date"
              value={birthday}
              onChange={(e) => setBirthday(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Blood Group</label>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Occupation</label>
            <input
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="Doctor / Student"
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Mirpur-10, Dhaka"
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Allergies</label>
            <input
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-500">Child Of / Parent in Family Tree (optional)</label>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
          >
            <option value="">Auto (based on relation)</option>
            {members
              .filter((m) => m.id !== member?.id)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.relation})
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-slate-500">Login Email (grants household access)</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="member@gmail.com (optional)"
            className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
          />
        </div>

        <div className="flex gap-2.5 pt-2">
          {member && member.relation !== 'Self' && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(member.id)}
              className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          )}
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-xl bg-[#2ECC71] text-white text-xs font-bold cursor-pointer shadow-sm"
          >
            {member ? 'Save Changes' : 'Add Member'}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
};
