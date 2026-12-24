import React from 'react';
import { ExternalLink, SearchCheck, ShieldCheck } from 'lucide-react';
import { BOT_URL } from '../../config/site';
import { useI18n } from '../../i18n';
import { getPlatformDict } from '../../i18n/platform';
import { useRouter } from '../../utils/router';
import './jobs.css';

export const JobsSidebar: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const p = getPlatformDict(lang);
  const s = p.jobsShowcase.sidebar;

  return (
    <aside aria-label={s.safeTitle} className="space-y-4 lg:sticky lg:top-28">
      {/* Safe response tips */}
      <section className="jf-jobs-glass rounded-[22px] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#17BEFF] shrink-0" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-[var(--text-primary)] leading-snug">
            {s.safeTitle}
          </h2>
        </div>
        <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
          {s.safeRules.map((rule) => (
            <li key={rule} className="flex items-start gap-2.5 leading-snug">
              <span
                aria-hidden="true"
                className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#17BEFF] shrink-0"
              />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Offer scanner link */}
      <section className="jf-jobs-glass rounded-[22px] p-5 space-y-3">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          {s.scannerTitle}
        </h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {s.scannerDesc}
        </p>
        <button
          type="button"
          onClick={() => navigate('/', '#scanner')}
          className="w-full min-h-[44px] px-4 rounded-full border border-[var(--border-strong)] hover:border-[#17BEFF] bg-[var(--bg-page)]/50 text-sm font-bold text-[var(--text-primary)] inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
        >
          <SearchCheck className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
          <span>{s.scannerBtn}</span>
        </button>
      </section>

      {/* Telegram bot fallback */}
      <section className="jf-jobs-glass rounded-[22px] p-5 space-y-3">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">
          {s.botTitle}
        </h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {s.botDesc}
        </p>
        <a
          href={BOT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[44px] px-4 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
        >
          <span>{s.botBtn}</span>
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </a>
      </section>
    </aside>
  );
};

export default JobsSidebar;
