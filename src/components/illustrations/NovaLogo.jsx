import React from 'react';

export function NovaLogo({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="novaGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#novaGrad)" />
      <rect
        x="8"
        y="12"
        width="24"
        height="16"
        rx="3.5"
        stroke="white"
        strokeWidth="2"
        fill="rgba(255,255,255,0.08)"
      />
      <path
        d="M9.5 13.5L20 21.5L30.5 13.5"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="30" cy="10" r="3.5" fill="#0B1120" stroke="#F8FAFC" strokeWidth="1.5" />
      <circle cx="30" cy="10" r="1.4" fill="#3B82F6" />
    </svg>
  );
}
