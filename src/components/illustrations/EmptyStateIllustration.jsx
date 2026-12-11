import React from 'react';

export function EmptyStateIllustration({ variant = 'inbox', className = '' }) {
  const accent = variant === 'drafts' ? '#8B5CF6' : '#3B82F6';
  return (
    <svg
      viewBox="0 0 180 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="90" cy="65" r="52" fill={accent} fillOpacity="0.08" />
      <rect
        x="38"
        y="34"
        width="104"
        height="64"
        rx="12"
        className="fill-white dark:fill-deepslate stroke-slate-200 dark:stroke-slate-700"
        strokeWidth="1.5"
      />
      <path
        d="M46 44L90 73L134 44"
        stroke={accent}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="136" cy="36" r="10" fill={accent} fillOpacity="0.18" />
      <circle cx="136" cy="36" r="4" fill={accent} />
    </svg>
  );
}
