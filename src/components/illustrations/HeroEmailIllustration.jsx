import React from 'react';

export function HeroEmailIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 480 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Abstract intelligent email workspace illustration"
    >
      <defs>
        <linearGradient id="heroCardBg" x1="60" y1="60" x2="420" y2="320" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#151E30" />
          <stop offset="100%" stopColor="#0B1120" />
        </linearGradient>
        <linearGradient id="heroAccent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <radialGradient id="orbitalGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="240" cy="190" r="170" fill="url(#orbitalGlow)" />

      {/* Subtle Orbital Rings */}
      <ellipse
        cx="240"
        cy="190"
        rx="200"
        ry="92"
        transform="rotate(-14 240 190)"
        stroke="#3B82F6"
        strokeOpacity="0.25"
        strokeWidth="1.2"
        strokeDasharray="6 6"
      />
      <ellipse
        cx="240"
        cy="190"
        rx="165"
        ry="120"
        transform="rotate(18 240 190)"
        stroke="#8B5CF6"
        strokeOpacity="0.22"
        strokeWidth="1.2"
      />

      {/* Orbital AI Nodes */}
      <circle cx="72" cy="148" r="5" fill="#3B82F6" />
      <circle cx="408" cy="224" r="5" fill="#8B5CF6" />
      <circle cx="342" cy="78" r="3.5" fill="#60A5FA" />

      {/* Layered 3D-inspired Envelope & Workspace Card */}
      <rect
        x="86"
        y="84"
        width="308"
        height="212"
        rx="18"
        fill="url(#heroCardBg)"
        stroke="#334155"
        strokeWidth="1.5"
      />

      {/* Envelope Flap Geometry */}
      <path
        d="M106 112L240 202L374 112"
        stroke="url(#heroAccent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Floating Draft Summary Lines */}
      <rect x="116" y="136" width="104" height="10" rx="5" fill="#3B82F6" fillOpacity="0.35" />
      <rect x="116" y="156" width="168" height="8" rx="4" fill="#94A3B8" fillOpacity="0.3" />
      <rect x="116" y="222" width="144" height="8" rx="4" fill="#94A3B8" fillOpacity="0.25" />
      <rect x="116" y="238" width="212" height="8" rx="4" fill="#94A3B8" fillOpacity="0.2" />

      {/* Human-in-the-Loop Approval Pill */}
      <rect
        x="234"
        y="250"
        width="138"
        height="34"
        rx="10"
        fill="url(#heroAccent)"
      />
      <path
        d="M254 267L260 273L272 261"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="282" y="263" width="70" height="8" rx="4" fill="white" fillOpacity="0.92" />

      {/* Shield Badge */}
      <rect
        x="336"
        y="64"
        width="76"
        height="32"
        rx="10"
        fill="#151E30"
        stroke="#3B82F6"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
      <circle cx="354" cy="80" r="5" fill="#10B981" />
      <rect x="366" y="76" width="32" height="8" rx="4" fill="#E2E8F0" fillOpacity="0.85" />
    </svg>
  );
}
