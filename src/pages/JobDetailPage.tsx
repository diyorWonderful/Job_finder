import React from 'react';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';

export const JobDetailPage: React.FC<{ slug: string }> = () => {
  const { lang } = useI18n();
  const p = getPlatformDict(lang);

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[920px] jf-stagger">
        <div className="jf-skeleton h-10 w-2/3 rounded-[12px]" />
        <p className="jf-fade-up mt-4 text-sm text-[var(--text-secondary)]">{p.common.loading}</p>
      </div>
    </div>
  );
};

export default JobDetailPage;
