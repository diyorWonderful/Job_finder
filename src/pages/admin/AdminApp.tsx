import React, { useEffect, useState } from 'react';
import { getCurrentUserWithProfile, getMfaAssuranceLevel, signOut, type AuthSnapshot } from '../../api/auth';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { getPlatformDict } from '../../i18n/platform';
import { canAccessAdmin, requiresAdminMfa } from '../../lib/roles';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useRouter, type AdminSection } from '../../utils/router';
import { AdminApplications } from './AdminApplications';
import { AdminAuditLog } from './AdminAuditLog';
import { AdminCompanies } from './AdminCompanies';
import { AdminContent } from './AdminContent';
import { AdminDashboard } from './AdminDashboard';
import { AdminDeals } from './AdminDeals';
import { AdminLayout } from './AdminLayout';
import { AdminMfaGate } from './AdminMfaGate';
import { AdminReports } from './AdminReports';
import { AdminSettings } from './AdminSettings';
import { AdminUsers } from './AdminUsers';
import { AdminVacancies } from './AdminVacancies';

const INACTIVITY_LIMIT_MS = 30 * 60 * 1000; // 30 minutes

export const AdminApp: React.FC<{ section: AdminSection }> = ({ section }) => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const a = getAdminDict(lang);
  const p = getPlatformDict(lang);

  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [auth, setAuth] = useState<AuthSnapshot | null>(null);
  const [mfaSatisfied, setMfaSatisfied] = useState(false);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    getCurrentUserWithProfile()
      .then(async (snap) => {
        if (cancelled) return;
        if (!snap?.user) {
          navigate('/login?next=/admin');
          return;
        }
        setAuth(snap);
        const role = snap.profile?.role;
        if (canAccessAdmin(role) && requiresAdminMfa(role)) {
          try {
            const mfa = await getMfaAssuranceLevel();
            if (!cancelled) setMfaSatisfied(mfa.currentLevel === 'aal2');
          } catch {
            if (!cancelled) setMfaSatisfied(false);
          }
        } else {
          setMfaSatisfied(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [configured, navigate]);

  // 30-minute inactivity auto-logout
  useEffect(() => {
    if (!auth) return;
    let timer = window.setTimeout(() => {
      void signOut().finally(() => navigate('/login?next=/admin&reason=timeout'));
    }, INACTIVITY_LIMIT_MS);

    let lastReset = Date.now();
    const reset = () => {
      const now = Date.now();
      if (now - lastReset < 1000) return;
      lastReset = now;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void signOut().finally(() => navigate('/login?next=/admin&reason=timeout'));
      }, INACTIVITY_LIMIT_MS);
    };

    const events: (keyof WindowEventMap)[] = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [auth, navigate]);

  const handleSignOut = () => {
    void signOut().finally(() => navigate('/login?next=/admin'));
  };

  if (!configured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-page)] text-[var(--text-primary)]">
        <section className="max-w-[520px] p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] space-y-3">
          <h1 className="text-2xl font-extrabold">{p.common.unavailableTitle}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{p.common.unavailableDesc}</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-2 min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
          >
            {a.backToSite}
          </button>
        </section>
      </div>
    );
  }

  if (loading || !auth) {
    return (
      <div className="min-h-screen p-8 space-y-4 bg-[var(--bg-page)]">
        <div className="jf-skeleton h-9 w-56 rounded-[10px]" />
        <div className="jf-skeleton h-64 w-full rounded-[16px]" />
      </div>
    );
  }

  const role = auth.profile?.role;
  if (auth.profile?.banned || !canAccessAdmin(role) || !role) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-page)] text-[var(--text-primary)]">
        <section className="max-w-[460px] p-8 rounded-[24px] border border-[#FF5C7A]/50 bg-[var(--bg-surface-solid)] space-y-4 text-center">
          <h1 className="text-2xl font-extrabold">{a.noAccessTitle}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{a.noAccessDesc}</p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
            >
              {a.backToSite}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold"
            >
              {a.signOut}
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (requiresAdminMfa(role) && !mfaSatisfied) {
    return <AdminMfaGate onVerified={() => setMfaSatisfied(true)} onSignOut={handleSignOut} />;
  }

  const goSection = (next: AdminSection) => {
    navigate(next ? `/admin/${next}` : '/admin');
  };

  const renderSection = () => {
    switch (section) {
      case '':
        return <AdminDashboard onNavigateSection={goSection} />;
      case 'vacancies':
        return <AdminVacancies />;
      case 'companies':
        return <AdminCompanies />;
      case 'applications':
        return <AdminApplications />;
      case 'deals':
        return <AdminDeals role={role} />;
      case 'reports':
        return <AdminReports role={role} />;
      case 'users':
        return <AdminUsers role={role} />;
      case 'content':
        return <AdminContent />;
      case 'settings':
        return <AdminSettings role={role} />;
      case 'audit':
        return <AdminAuditLog role={role} />;
      default:
        return <AdminDashboard onNavigateSection={goSection} />;
    }
  };

  return (
    <AdminLayout
      section={section}
      role={role}
      userEmail={auth.user.email || ''}
      onNavigateSection={goSection}
      onBackToSite={() => navigate('/')}
      onSignOut={handleSignOut}
    >
      {renderSection()}
    </AdminLayout>
  );
};

export default AdminApp;
