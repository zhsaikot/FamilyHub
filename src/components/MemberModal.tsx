import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Trash2 } from 'lucide-react';
import { FamilyMember } from '../data/familyData';
import { AvatarKey, PortraitAvatar } from './PortraitAvatar';

interface MemberModalProps {
  member: FamilyMember | null; // null = Add new member
  onClose: () => void;
  onSave: (member: FamilyMember) => void;
  onDelete?: (id: string) => void;
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const AVATAR_KEYS: AvatarKey[] = ['ziaul', 'nusrat', 'abbu', 'ammu', 'rayan', 'ayaan'];

export const MemberModal: React.FC<MemberModalProps> = ({ member, onClose, onSave, onDelete }) => {
  const [name, setName] = useState(member?.name || '');
  const [bnName, setBnName] = useState(member?.bnName || '');
  const [relation, setRelation] = useState(member?.relation || 'Member');
  const [birthday, setBirthday] = useState(member?.birthday || '1998-01-01');
  const [bloodGroup, setBloodGroup] = useState(member?.bloodGroup || 'O+');
  const [occupation, setOccupation] = useState(member?.occupation || '');
  const [location, setLocation] = useState(member?.location || 'Mirpur-10, Dhaka');
  const [phone, setPhone] = useState(member?.phone || '+880 17');
  const [allergies, setAllergies] = useState(member?.allergies || 'None');
  const [doctor, setDoctor] = useState(member?.doctor || '');
  const [avatarKey, setAvatarKey] = useState<AvatarKey>(member?.key || 'rayan');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: member?.id || String(Date.now()),
      key: avatarKey,
      name: name.trim(),
      bnName: bnName.trim() || name.trim(),
      relation: relation.trim() || 'Member',
      birthday,
      bloodGroup,
      occupation: occupation.trim() || 'Family Member',
      location: location.trim() || 'Dhaka',
      phone: phone.trim(),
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

        {/* Avatar Picker */}
        <div>
          <label className="text-[11px] font-semibold text-slate-500 block mb-1.5">Choose Portrait DP</label>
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
                <PortraitAvatar memberKey={k} size={40} ringColor={avatarKey === k ? '#0F5132' : '#CBD5E1'} />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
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
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Bangla Name</label>
            <input
              value={bnName}
              onChange={(e) => setBnName(e.target.value)}
              placeholder="বাংলা নাম"
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F6F8F7] dark:bg-[#0F1629] border border-slate-200 dark:border-white/10 text-xs outline-none"
            />
          </div>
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
