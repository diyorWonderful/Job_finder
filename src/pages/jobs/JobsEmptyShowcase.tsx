import React from 'react';
import { ArrowRight, ExternalLink, SearchCheck } from 'lucide-react';
import { BOT_URL } from '../../config/site';
import { useI18n } from '../../i18n';
import { getPlatformDict } from '../../i18n/platform';
import { getBackendStatus } from '../../lib/backendStatus';
import { useRouter } from '../../utils/router';
import { JobsGhostCards } from './JobsGhostCards';
import './jobs.css';

export const JobsEmptyShowcase: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const p = getPlatformDict(lang);
  const devStatus = import.meta.env.DEV ? getBackendStatus() : null;

  return (
    <section
      aria-live="polite"
      className="jf-fade-up space-y-6"
    >
      {/* Visual stage: scanning magnifying glass over 3 ghost cards */}
      <div className="relative rounded-[28px] border border-[var(--border-subtle)] jf-jobs-glass p-6 sm:p-8 overflow-hidden">
        <div className="relative mx-auto max-w-[760px]">
          <JobsGhostCards
            count={3}
            faded
            columnsClass="grid-cols-1 sm:grid-cols-3"
          />

          {/* Animated SVG loupe inspecting ghost cards */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="jf-jobs-loupe-scan w-28 h-28 sm:w-36 sm:h-36 drop-shadow-[0_18px_36px_rgba(23,190,255,0.45)]">
              <svg viewBox="0 0 140 140" fill="none" className="w-full h-full">
                <circle
                  cx="60"
                  cy="58"
                  r="36"
                  fill="rgba(2, 26, 110, 0.72)"
                  stroke="#17BEFF"
                  strokeWidth="9"
                />
                <circle
                  cx="60"
                  cy="58"
                  r="30"
                  stroke="#6BE3FF"
                  strokeOpacity="0.45"
                  strokeWidth="2"
                />
                <path
                  d="M87 85L116 114"
                  stroke="#6BE3FF"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M52 48V43C52 41.3431 53.3431 40 55 40H65C66.6569 40 68 41.3431 68 43V48"
                  stroke="#FFFFFF"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <rect x="42" y="48" width="36" height="24" rx="6" fill="#FFFFFF" />
                <path d="M42 58H78" stroke="#021A6E" strokeWidth="3" />
                <rect x="56" y="55" width="8" height="5" rx="2" fill="#17BEFF" />
              </svg>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6 max-w-[60ch] mx-auto text-center space-y-2.5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
            {p.jobsShowcase.emptyShowcaseTitle}
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            {p.jobsShowcase.emptyShowcaseBody}
          </p>
        </div>

        {/* Three glass action cards */}
        <div className="relative z-10 mt-7 grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <a
            href={BOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="jf-jobs-card-hover min-h-[44px] rounded-[18px] p-4 border border-[#17BEFF]/45 bg-[#17BEFF]/12 hover:bg-[#17BEFF]/18 flex flex-col justify-between gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
          >
            <div className="flex items-center justify-between gap-2 text-[#17BEFF]">
              <span className="text-sm font-extrabold text-[var(--text-primary)]">
                {p.jobsShowcase.actions.botCardTitle}
              </span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {p.jobsShowcase.actions.botCardDesc}
            </p>
          </a>

          <button
            type="button"
            onClick={() => navigate('/', '#scanner')}
            className="jf-jobs-card-hover min-h-[44px] rounded-[18px] p-4 border border-[var(--border-subtle)] bg-[var(--bg-page)]/55 flex flex-col justify-between gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
          >
            <div className="flex items-center justify-between gap-2 text-[#17BEFF]">
              <span className="text-sm font-extrabold text-[var(--text-primary)]">
                {p.jobsShowcase.actions.scannerCardTitle}
              </span>
              <SearchCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {p.jobsShowcase.actions.scannerCardDesc}
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate('/', '#roadmap')}
            className="jf-jobs-card-hover min-h-[44px] rounded-[18px] p-4 border border-[var(--border-subtle)] bg-[var(--bg-page)]/55 flex flex-col justify-between gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
          >
            <div className="flex items-center justify-between gap-2 text-[#17BEFF]">
              <span className="text-sm font-extrabold text-[var(--text-primary)]">
                {p.jobsShowcase.actions.roadmapCardTitle}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {p.jobsShowcase.actions.roadmapCardDesc}
            </p>
          </button>
        </div>

        {/* Strictly DEV-only diagnostics block (tree-shaken in production build) */}
        {import.meta.env.DEV && devStatus && !devStatus.isReady && (
          <details className="mt-6 rounded-[14px] border border-dashed border-[#F59E0B]/55 bg-[#F59E0B]/8 p-3.5 text-xs text-[var(--text-secondary)]">
            <summary className="cursor-pointer font-bold text-[#F59E0B] select-none min-h-[32px] flex items-center">
              Dev: что не настроено
            </summary>
            <div className="mt-2 space-y-1.5 font-mono">
              <p>status: {devStatus.status}</p>
              {devStatus.missingVars.length > 0 && (
                <p>missing: {devStatus.missingVars.join(', ')}</p>
              )}
              {devStatus.reasons.length > 0 && (
                <ul className="list-disc pl-5 space-y-0.5">
                  {devStatus.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-2 pt-1 font-sans">
                <button
                  type="button"
                  onClick={() => navigate('/status')}
                  className="min-h-[36px] px-3 rounded-full border border-[#F59E0B]/55 text-[#F59E0B] font-bold"
                >
                  Открыть /status
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/jobs?preview=1')}
                  className="min-h-[36px] px-3 rounded-full border border-[#17BEFF]/55 text-[#17BEFF] font-bold"
                >
                  Открыть ?preview=1
                </button>
              </div>
            </div>
          </details>
        )}
      </div>
    </section>
  );
};

export default JobsEmptyShowcase;
