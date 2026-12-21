import React from 'react';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';

export const AdminApp: React.FC<{ section: string }> = () => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);

  return (
    <div className="min-h-screen p-8 bg-[var(--bg-page)] text-[var(--text-primary)]">
      <h1 className="text-2xl font-extrabold">{a.brand}</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">{a.common.loading}</p>
    </div>
  );
};

export default AdminApp;
