import React from 'react';
import { ArrowRight, ExternalLink, SearchCheck } from 'lucide-react';
import { BOT_URL } from '../../config/site';
import { useI18n } from '../../i18n';
import { getPlatformDict } from '../../i18n/platform';
import { getBackendStatus } from '../../lib/backendStatus';
import { useRouter } from '../../utils/router';
import './featureSoon.css';

export type FeatureSoonVariant = 'auth' | 'deals' | 'jobs' | 'admin';

export interface FeatureSoonProps {
  variant: FeatureSoonVariant;
  compact?: boolean;
}

export const FeatureSoon: React.FC<FeatureSoonProps> = ({ variant, compact = false }) => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const p = getPlatformDict(lang);
  const copy = p.featureSoon[variant];
  const devStatus = import.meta.env.DEV ? getBackendStatus() : null;

  return (
    <section
      aria-live="polite"
      className={`jf-fade-up rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-md shadow-[0_18px_50px_-24px_rgba(2,15,74,0.45)] ${
        compact ? 'p-6' : 'p-6 sm:p-8'
      }`}
    >
      <div className={`flex flex-col ${compact ? 'gap-4' : 'sm:flex-row sm:items-center gap-6'}`}>
        {/* Animated CSS-only brand magnifying glass SVG (static in reduced mode) */}
        <div
          aria-hidden="true"
          className={`jf-soon-loupe shrink-0 ${compact ? 'w-16 h-16' : 'w-20 h-20 sm:w-24 sm:h-24'}`}
        >
          <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
            <rect width="120" height="120" rx="28" fill="#021A6E" />
            <rect
              x="2"
              y="2"
              width="116"
              height="116"
              rx="26"
              stroke="#17BEFF"
              strokeOpacity="0.32"
              strokeWidth="2"
            />
            <circle cx="53" cy="51" r="26" stroke="#17BEFF" strokeWidth="7" />
            <path d="M73 71L93 91" stroke="#6BE3FF" strokeWidth="8" strokeLinecap="round" />
            <path
              d="M46 43V39C46 37.3431 47.3431 36 49 36H57C58.6569 36 60 37.3431 60 39V43"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <rect x="38" y="43" width="30" height="20" rx="5" fill="#FFFFFF" />
            <path d="M38 51H68" stroke="#021A6E" strokeWidth="2.5" />
            <rect x="50" y="49" width="6" height="4" rx="1.5" fill="#17BEFF" />
            <circle cx="24" cy="26" r="3.5" fill="#6BE3FF" className="jf-soon-spark" />
            <circle cx="96" cy="30" r="3" fill="#17BEFF" className="jf-soon-spark jf-soon-spark-2" />
            <circle cx="28" cy="92" r="2.5" fill="#FFFFFF" className="jf-soon-spark jf-soon-spark-3" />
          </svg>
        </div>

        <div className="space-y-2 min-w-0">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-snug">
            {copy.title}
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            {copy.body}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2.5">
        <a
          href={BOT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
        >
          <span>{p.featureSoon.openBot}</span>
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={() => navigate('/', '#scanner')}
          className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-page)]/60 hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
        >
          <SearchCheck className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
          <span>{p.featureSoon.openScanner}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/', '#roadmap')}
          className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
        >
          <span>{p.featureSoon.howItWorks}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {import.meta.env.DEV && devStatus && (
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
            <button
              type="button"
              onClick={() => navigate('/status')}
              className="mt-2 min-h-[36px] px-3 rounded-full border border-[#F59E0B]/55 text-[#F59E0B] font-sans font-bold"
            >
              Открыть /status
            </button>
          </div>
        </details>
      )}
    </section>
  );
};

export default FeatureSoon;
