import React from 'react';

interface FamilyHubLogoProps {
  size?: number;
  className?: string;
}

export const FamilyHubLogo: React.FC<FamilyHubLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="FamilyHub Logo"
    >
      <defs>
        <linearGradient id="fhLogoGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2ECC71" />
          <stop offset="100%" stopColor="#0F5132" />
        </linearGradient>
      </defs>
      {/* Squircle Badge */}
      <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#fhLogoGrad)" />
      <rect x="2.5" y="2.5" width="59" height="59" rx="17.5" stroke="white" strokeOpacity="0.22" />

      {/* Home Roof */}
      <path
        d="M14 31L32 16L50 31"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Home Base */}
      <path
        d="M19 29V45C19 46.6569 20.3431 48 22 48H42C43.6569 48 45 46.6569 45 45V29"
        stroke="#FFFFFF"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Connected Family Nodes (Parents + Child) */}
      <circle cx="26.5" cy="34.5" r="2.6" fill="#FDE68A" />
      <circle cx="37.5" cy="34.5" r="2.6" fill="#FDE68A" />
      <circle cx="32" cy="40.5" r="3" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
};
