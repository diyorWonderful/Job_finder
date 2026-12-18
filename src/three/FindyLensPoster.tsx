import React from 'react';
import { useI18n } from '../i18n';

export const FindyLensPoster: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t } = useI18n();

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none ${className}`}
      data-testid="findy-lens-poster"
    >
      <svg
        viewBox="0 0 620 520"
        className="w-full max-w-[560px] h-auto drop-shadow-[0_28px_60px_rgba(23,190,255,0.22)]"
        role="img"
        aria-label={t.hero.lensLabel}
      >
        <defs>
          <radialGradient id="poster-glow" cx="0.48" cy="0.48" r="0.5">
            <stop offset="0%" stopColor="#17BEFF" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#0A56F0" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#020F4A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="poster-rim" x1="0.15" y1="0.1" x2="0.85" y2="0.9">
            <stop offset="0%" stopColor="#6BE3FF" />
            <stop offset="50%" stopColor="#0A63FF" />
            <stop offset="100%" stopColor="#17BEFF" />
          </linearGradient>
          <linearGradient id="poster-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6BE3FF" stopOpacity="0.28" />
            <stop offset="50%" stopColor="#0A56F0" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#021A6E" stopOpacity="0.36" />
          </linearGradient>
        </defs>

        <circle cx="295" cy="255" r="225" fill="url(#poster-glow)" />

        {/* Subtle cyan sparkles */}
        <circle cx="122" cy="215" r="3" fill="#6BE3FF" fillOpacity="0.65" />
        <circle cx="148" cy="340" r="2.5" fill="#17BEFF" fillOpacity="0.55" />
        <circle cx="478" cy="242" r="3.5" fill="#6BE3FF" fillOpacity="0.6" />
        <circle cx="230" cy="78" r="2.5" fill="#6BE3FF" fillOpacity="0.5" />
        <circle cx="388" cy="96" r="2" fill="#22D3A0" fillOpacity="0.65" />

        {/* Lens handle */}
        <path
          d="M386 346L478 438"
          fill="none"
          stroke="url(#poster-rim)"
          strokeWidth="34"
          strokeLinecap="round"
        />
        <path
          d="M386 346L478 438"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.24"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Lens body */}
        <circle
          cx="295"
          cy="255"
          r="130"
          fill="url(#poster-glass)"
          stroke="url(#poster-rim)"
          strokeWidth="20"
        />
        <path
          d="M214 190C234 160 272 145 314 148"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.48"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Briefcase inside lens */}
        <g transform="translate(228 202)">
          <path
            d="M44 26V14C44 8.477 48.477 4 54 4H80C85.523 4 90 8.477 90 14V26"
            fill="none"
            stroke="#6BE3FF"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <rect width="134" height="86" y="24" rx="18" fill="#F4F8FF" />
          <path d="M0 55H134" fill="none" stroke="#021A6E" strokeWidth="5" />
          <rect x="54" y="46" width="26" height="18" rx="6" fill="#17BEFF" />
        </g>

        {/* Floating example cards positioned outside lens rim */}
        <g transform="translate(18 46) rotate(-6)">
          <rect
            width="162"
            height="76"
            rx="16"
            fill="#021A6E"
            fillOpacity="0.92"
            stroke="#6BE3FF"
            strokeOpacity="0.45"
          />
          <text x="16" y="26" fill="#6BE3FF" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">
            {t.hero.exampleBadge}
          </text>
          <text x="16" y="50" fill="#FFFFFF" fontSize="13.5" fontWeight="700" fontFamily="Manrope, sans-serif">
            {t.hero.posterCard1}
          </text>
        </g>

        <g transform="translate(432 94) rotate(7)">
          <rect
            width="162"
            height="76"
            rx="16"
            fill="#021A6E"
            fillOpacity="0.92"
            stroke="#22D3A0"
            strokeOpacity="0.5"
          />
          <text x="16" y="26" fill="#22D3A0" fontSize="11" fontWeight="700" fontFamily="Manrope, sans-serif">
            {t.hero.exampleBadge}
          </text>
          <text x="16" y="50" fill="#FFFFFF" fontSize="13.5" fontWeight="700" fontFamily="Manrope, sans-serif">
            {t.hero.posterCard2}
          </text>
        </g>
      </svg>
    </div>
  );
};
