import React from 'react';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';

export const LoginPage: React.FC<{ nextPath?: string }> = () => {
  const { lang } = useI18n();
  const p = getPlatformDict(lang);

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[520px] jf-stagger">
        <h1 className="jf-fade-up display-section text-[var(--text-primary)]">{p.login.title}</h1>
        <p className="jf-fade-up mt-3 text-sm text-[var(--text-secondary)]">{p.common.loading}</p>
      </div>
    </div>
  );
};

export default LoginPage;
