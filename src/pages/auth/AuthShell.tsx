import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useI18n } from '../../i18n';
import { getAuthDict } from '../../i18n/auth';
import './auth.css';

export const AuthSuccessCheck: React.FC = () => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
    className="w-11 h-11 text-[#10B981]"
  >
    <circle cx="20" cy="20" r="18" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2" />
    <path
      d="M12 20.5L17.5 26L28.5 14.5"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="jf-auth-check-path"
    />
  </svg>
);

export interface AuthShellProps {
  title: string;
  subtitle: string;
  backLabel: string;
  onBack: () => void;
  children: React.ReactNode;
}

export const AuthShell: React.FC<AuthShellProps> = ({
  title,
  subtitle,
  backLabel,
  onBack,
  children,
}) => {
  const { lang } = useI18n();
  const d = getAuthDict(lang);

  return (
    <div className="jf-auth-root pt-28 pb-20 px-4 sm:px-8">
      {/* Static brand gradient + slow CSS aurora (0 WebGL / 0 canvas) */}
      <div aria-hidden="true" className="jf-auth-aurora">
        <div className="jf-auth-orb jf-auth-orb-1" />
        <div className="jf-auth-orb jf-auth-orb-2" />
      </div>

      <div className="relative z-[1] mx-auto max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left column: Glass card form */}
        <div className="lg:col-span-6 w-full max-w-[480px] mx-auto lg:mx-0 jf-stagger">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF] rounded-lg"
          >
            {backLabel}
          </button>

          <h1 className="jf-fade-up mt-2 display-section text-[var(--text-primary)]">{title}</h1>
          <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            {subtitle}
          </p>

          <div className="jf-fade-up mt-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-md p-6 sm:p-8 shadow-[0_24px_64px_-28px_rgba(2,15,74,0.5)]">
            {children}
          </div>
        </div>

        {/* Right column: Calm brand showcase (desktop only) */}
        <aside
          aria-label="JobFinder"
          className="hidden lg:flex lg:col-span-6 flex-col items-center justify-center p-8 text-center"
        >
          <div aria-hidden="true" className="jf-auth-floaty w-60 h-60 relative">
            <svg viewBox="0 0 240 240" fill="none" className="w-full h-full drop-shadow-[0_24px_48px_rgba(23,190,255,0.22)]">
              <rect x="20" y="20" width="200" height="200" rx="52" fill="#021A6E" />
              <rect
                x="22"
                y="22"
                width="196"
                height="196"
                rx="50"
                stroke="#17BEFF"
                strokeOpacity="0.34"
                strokeWidth="3"
              />
              <circle cx="106" cy="104" r="48" stroke="#17BEFF" strokeWidth="13" />
              <path d="M143 141L182 180" stroke="#6BE3FF" strokeWidth="14" strokeLinecap="round" />
              <path
                d="M92 89V82C92 78.6863 94.6863 76 98 76H114C117.314 76 120 78.6863 120 82V89"
                stroke="#FFFFFF"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <rect x="77" y="89" width="58" height="39" rx="9" fill="#FFFFFF" />
              <path d="M77 104H135" stroke="#021A6E" strokeWidth="4" />
              <rect x="100" y="100" width="12" height="8" rx="3" fill="#17BEFF" />
              <circle cx="54" cy="56" r="6" fill="#6BE3FF" className="jf-auth-spark" />
              <circle cx="186" cy="64" r="5" fill="#17BEFF" className="jf-auth-spark jf-auth-spark-2" />
              <circle cx="62" cy="182" r="4.5" fill="#FFFFFF" className="jf-auth-spark jf-auth-spark-3" />
            </svg>
          </div>

          <ul className="mt-8 w-full max-w-[360px] space-y-3 text-left">
            {d.showcase.bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-center gap-3 px-4 py-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-sm text-sm font-semibold text-[var(--text-primary)]"
              >
                <ShieldCheck className="w-5 h-5 text-[#17BEFF] shrink-0" aria-hidden="true" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
};

export default AuthShell;
