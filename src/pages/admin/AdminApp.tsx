import React, { useEffect } from 'react';
import { signOut } from '../../api/auth';
import { RequireAuth, RequireMfa, RequireRole } from '../../components/RouteGuards';
import { useAuthSession } from '../../lib/authStore';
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

const AdminAppInner: React.FC<{ section: AdminSection }> = ({ section }) => {
  const { navigate } = useRouter();
  const { user, profile, refresh } = useAuthSession();

  // 30-minute inactivity auto-logout
  useEffect(() => {
    if (!user) return;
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
  }, [user, navigate]);

  const handleSignOut = () => {
    void signOut().finally(() => navigate('/login?next=/admin'));
  };

  const role = profile?.role;
  if (!role || !user) return null;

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
    <RequireMfa
      fallbackGate={
        <AdminMfaGate
          onVerified={() => void refresh()}
          onSignOut={handleSignOut}
        />
      }
    >
      <AdminLayout
        section={section}
        role={role}
        userEmail={user.email || ''}
        onNavigateSection={goSection}
        onBackToSite={() => navigate('/')}
        onSignOut={handleSignOut}
      >
        {renderSection()}
      </AdminLayout>
    </RequireMfa>
  );
};

export const AdminApp: React.FC<{ section: AdminSection }> = ({ section }) => (
  <RequireAuth>
    <RequireRole minRole="editor">
      <AdminAppInner section={section} />
    </RequireRole>
  </RequireAuth>
);

export default AdminApp;
