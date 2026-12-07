import React from 'react';

export type AvatarKey = 'ziaul' | 'nusrat' | 'abbu' | 'ammu' | 'rayan' | 'ayaan';

interface PortraitAvatarProps {
  memberKey: AvatarKey;
  photoUrl?: string;
  size?: number;
  ringColor?: string;
  className?: string;
}

export const PortraitAvatar: React.FC<PortraitAvatarProps> = ({
  memberKey,
  photoUrl,
  size = 48,
  ringColor = '#2ECC71',
  className = '',
}) => {
  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        boxShadow: `0 0 0 2px ${ringColor}`,
      }}
    >
      {photoUrl ? (
        <img src={photoUrl} alt={memberKey} className="w-full h-full object-cover" />
      ) : (
        <svg viewBox="0 0 48 48" width="100%" height="100%" aria-label={memberKey}>
          {memberKey === 'ziaul' && (
            <>
              <circle cx="24" cy="24" r="24" fill="#D1FAE5" />
              <path d="M8 46c2-9 8-13 16-13s14 4 16 13" fill="#0F5132" />
              <circle cx="24" cy="20" r="9.5" fill="#D99B72" />
              <path d="M14.5 18c0-6 4.5-10 9.5-10s9.5 4 9.5 10c-2-2.5-5-3.5-9.5-3.5S16.5 15.5 14.5 18z" fill="#1E293B" />
              <path d="M16 23c1.5 4 4.5 6.5 8 6.5s6.5-2.5 8-6.5c-1.5 1.5-4 2.5-8 2.5s-6.5-1-8-2.5z" fill="#1E293B" />
              <circle cx="20.5" cy="20" r="1.1" fill="#0F172A" />
              <circle cx="27.5" cy="20" r="1.1" fill="#0F172A" />
              <path d="M21 24.5c1.5 1.3 4.5 1.3 6 0" stroke="#7C2D12" strokeWidth="1.3" strokeLinecap="round" fill="none" />
            </>
          )}
          {memberKey === 'nusrat' && (
            <>
              <circle cx="24" cy="24" r="24" fill="#FEF3C7" />
              <path d="M10 46c1.5-10 6.5-15 14-15s12.5 5 14 15" fill="#0F5132" />
              <path d="M13 21c0-7 5-12 11-12s11 5 11 12v10c-3 2-7 3-11 3s-8-1-11-3V21z" fill="#146C43" />
              <circle cx="24" cy="21" r="8.2" fill="#E6AE88" />
              <circle cx="21" cy="20.5" r="1" fill="#0F172A" />
              <circle cx="27" cy="20.5" r="1" fill="#0F172A" />
              <path d="M21.5 24.5c1.5 1.2 3.5 1.2 5 0" stroke="#9A3412" strokeWidth="1.2" strokeLinecap="round" fill="none" />
            </>
          )}
          {memberKey === 'abbu' && (
            <>
              <circle cx="24" cy="24" r="24" fill="#E0E7FF" />
              <path d="M8 46c2-9 8-13 16-13s14 4 16 13" fill="#334155" />
              <circle cx="24" cy="20" r="9.5" fill="#D2956C" />
              <path d="M14.5 18c0-5.5 4.5-9.5 9.5-9.5s9.5 4 9.5 9.5c-2.5-2-5.5-2.5-9.5-2.5s-7 .5-9.5 2.5z" fill="#94A3B8" />
              <path d="M16 23c1.5 4.2 4.5 6.8 8 6.8s6.5-2.6 8-6.8c-1.5 1.5-4 2.5-8 2.5s-6.5-1-8-2.5z" fill="#CBD5E1" />
              <circle cx="20" cy="20" r="2.8" stroke="#1E293B" strokeWidth="1.1" fill="none" />
              <circle cx="28" cy="20" r="2.8" stroke="#1E293B" strokeWidth="1.1" fill="none" />
              <path d="M22.8 20h2.4" stroke="#1E293B" strokeWidth="1.1" />
              <circle cx="20" cy="20" r="0.9" fill="#0F172A" />
              <circle cx="28" cy="20" r="0.9" fill="#0F172A" />
            </>
          )}
          {memberKey === 'ammu' && (
            <>
              <circle cx="24" cy="24" r="24" fill="#DCFCE7" />
              <path d="M9 46c2-9.5 7.5-14 15-14s13 4.5 15 14" fill="#047857" />
              <path d="M12 22c0-7.5 5.5-12.5 12-12.5s12 5 12 12.5v9c-3 2-7 3-12 3s-9-1-12-3v-9z" fill="#A7F3D0" />
              <circle cx="24" cy="21" r="8.4" fill="#DBA078" />
              <path d="M16 18c2-2 5-3 8-3s6 1 8 3" stroke="#64748B" strokeWidth="2" fill="none" />
              <circle cx="21" cy="20.5" r="1" fill="#0F172A" />
              <circle cx="27" cy="20.5" r="1" fill="#0F172A" />
              <path d="M21.5 24.5c1.5 1.2 3.5 1.2 5 0" stroke="#9A3412" strokeWidth="1.2" strokeLinecap="round" fill="none" />
            </>
          )}
          {memberKey === 'rayan' && (
            <>
              <circle cx="24" cy="24" r="24" fill="#E0F2FE" />
              <path d="M8 46c2-9 8-13 16-13s14 4 16 13" fill="#0284C7" />
              <circle cx="24" cy="20.5" r="9" fill="#DF9F75" />
              <path d="M14.5 19c0-6.5 4.5-11 9.5-11 5.5 0 9.5 4 9.5 11-2-3-5-4.5-9.5-4.5S16.5 16 14.5 19z" fill="#0F172A" />
              <circle cx="20.5" cy="20.5" r="1" fill="#0F172A" />
              <circle cx="27.5" cy="20.5" r="1" fill="#0F172A" />
              <path d="M21 24.5c1.8 1.5 4.2 1.5 6 0" stroke="#7C2D12" strokeWidth="1.3" strokeLinecap="round" fill="none" />
            </>
          )}
          {memberKey === 'ayaan' && (
            <>
              <circle cx="24" cy="24" r="24" fill="#FEF08A" />
              <path d="M11 46c1.5-8 6-11.5 13-11.5s11.5 3.5 13 11.5" fill="#2ECC71" />
              <circle cx="24" cy="22" r="9" fill="#EAB38D" />
              <path d="M16 17c1-4 4-6.5 8-6.5s7 2.5 8 6.5c-2-1.5-5-2-8-2s-6 .5-8 2z" fill="#334155" />
              <circle cx="20.5" cy="22" r="1.2" fill="#0F172A" />
              <circle cx="27.5" cy="22" r="1.2" fill="#0F172A" />
              <path d="M21.5 25.5c1.5 1.5 3.5 1.5 5 0" stroke="#9A3412" strokeWidth="1.3" strokeLinecap="round" fill="none" />
            </>
          )}
        </svg>
      )}
    </div>
  );
};
