import React from 'react';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { useRouter } from '../utils/router';

export const JobsPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const p = getPlatformDict(lang);

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1160px] jf-stagger">
        <h1 className="jf-fade-up display-section text-[var(--text-primary)]">{p.jobs.title}</h1>
        <p className="jf-fade-up mt-3 text-base text-[var(--text-secondary)]">{p.jobs.subtitle}</p>
        <div className="jf-fade-up mt-8 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <p className="text-sm text-[var(--text-secondary)]">{p.common.loading}</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-4 min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
          >
            {p.common.backHome}
          </button>
        </div>
      </div>
    </div>
  );
};

export default JobsPage;
