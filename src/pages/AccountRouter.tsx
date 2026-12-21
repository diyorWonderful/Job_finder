import React, { useEffect } from 'react';
import { setDynamicMeta } from '../components/SeoHead';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import type { AccountSection } from '../utils/router';
import AccountEmployerPage from './AccountEmployerPage';
import AccountPage from './AccountPage';
import AccountSecurityPage from './AccountSecurityPage';

export const AccountRouter: React.FC<{ section: AccountSection }> = ({ section }) => {
  const { lang } = useI18n();
  const d = getAuthDict(lang);

  useEffect(() => {
    setDynamicMeta(d.account.metaTitle, d.account.metaDesc);
  }, [d.account.metaTitle, d.account.metaDesc]);

  switch (section) {
    case 'employer':
      return <AccountEmployerPage />;
    case 'security':
      return <AccountSecurityPage />;
    default:
      return <AccountPage />;
  }
};

export default AccountRouter;
