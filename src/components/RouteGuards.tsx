import React, { useEffect } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { signOut } from '../api/auth';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { getPlatformDict } from '../i18n/platform';
import { useAuthSession } from '../lib/authStore';
import { canAccessAdmin, hasMinRole, requiresAdminMfa } from '../lib/roles';
import type { UserRole } from '../types/db';
import { useRouter } from '../utils/router';

export const GuardSkeleton: React.FC = () => (
  <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
    <div className="mx-auto max-w-[820px] space-y-4">
      <div className="jf-skeleton h-9 w-56 rounded-[12px]" />
      <div className="jf-skeleton h-52 w-full rounded-[20px]" />
    </div>
  </div>
);

export const RequireAuth: React.FC<{
  children: React.ReactNode;
  allowPendingTerms?: boolean;
}> = ({ children, allowPendingTerms = false }) => {
  const { lang } = useI18n();
  const { navigate, pathname, search } = useRouter();
  const d = getAuthDict(lang);
  const p = getPlatformDict(lang);
  const { configured, loading, user, profile } = useAuthSession();

  const currentUrl = `${pathname}${search}`;

  useEffect(() => {
    if (!configured || loading) return;
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(currentUrl)}`);
      return;
    }
    if (!allowPendingTerms && profile && !profile.terms_accepted_at) {
      navigate(`/login?next=${encodeURIComponent(currentUrl)}`);
    }
  }, [configured, loading, user, profile, allowPendingTerms, navigate, currentUrl]);

  if (!configured) {
    return (
      <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
        <div className="mx-auto max-w-[520px] p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3">
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            {p.common.unavailableTitle}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">{p.common.unavailableDesc}</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
          >
            {d.guards.backHomeBtn}
          </button>
        </div>
      </div>
    );
  }

  if (loading || !user || (!allowPendingTerms && profile && !profile.terms_accepted_at)) {
    return <GuardSkeleton />;
  }

  if (profile?.banned) {
    return (
      <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
        <section className="mx-auto max-w-[480px] p-8 rounded-[24px] border border-[#FF5C7A]/50 bg-[var(--bg-surface)] space-y-4 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#FF5C7A]/15 text-[#FF5C7A] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            {d.guards.bannedTitle}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">{d.guards.bannedDesc}</p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/support')}
              className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
            >
              /support
            </button>
            <button
              type="button"
              onClick={() => void signOut().finally(() => navigate('/'))}
              className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold"
            >
              {d.guards.signOutBtn}
            </button>
          </div>
        </section>
      </div>
    );
  }

  return <>{children}</>;
};

export const RequireRole: React.FC<{
  minRole: UserRole;
  children: React.ReactNode;
}> = ({ minRole, children }) => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const { loading, profile } = useAuthSession();

  if (loading) return <GuardSkeleton />;

  if (!hasMinRole(profile?.role, minRole)) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-page)] text-[var(--text-primary)]">
        <section className="max-w-[460px] p-8 rounded-[24px] border border-[#FF5C7A]/50 bg-[var(--bg-surface-solid)] space-y-4 text-center">
          <h1 className="text-2xl font-extrabold">{d.guards.noAccessTitle}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{d.guards.noAccessDesc}</p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
            >
              {d.guards.backHomeBtn}
            </button>
            <button
              type="button"
              onClick={() => void signOut().finally(() => navigate('/login'))}
              className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold"
            >
              {d.guards.signOutBtn}
            </button>
          </div>
        </section>
      </div>
    );
  }

  return <>{children}</>;
};

export const RequireMfa: React.FC<{
  children: React.ReactNode;
  fallbackGate?: React.ReactNode;
}> = ({ children, fallbackGate }) => {
  const { lang } = useI18n();
  const { navigate, pathname, search } = useRouter();
  const d = getAuthDict(lang);
  const { loading, profile, mfa, totpFactors } = useAuthSession();

  if (loading) return <GuardSkeleton />;

  const role = profile?.role;
  if (!canAccessAdmin(role)) return <>{children}</>;

  const verifiedFactors = totpFactors.filter((f) => f.status === 'verified');
  const nextTarget = encodeURIComponent(`${pathname}${search}`);

  // All staff must have a verified TOTP factor enrolled before entering /admin
  if (verifiedFactors.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-page)] text-[var(--text-primary)]">
        <section className="max-w-[480px] p-8 rounded-[24px] border border-[#17BEFF]/45 bg-[var(--bg-surface-solid)] space-y-4 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#17BEFF]/15 text-[#17BEFF] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-extrabold">{d.guards.mfaRequiredTitle}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{d.guards.mfaRequiredDesc}</p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/account/security?next=${nextTarget}`)}
              className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
            >
              {d.guards.setupMfaBtn}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold"
            >
              {d.guards.backHomeBtn}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Admin / superadmin strictly require aal2 session level
  if (requiresAdminMfa(role) && mfa?.currentLevel !== 'aal2') {
    if (fallbackGate) return <>{fallbackGate}</>;
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-page)] text-[var(--text-primary)]">
        <section className="max-w-[480px] p-8 rounded-[24px] border border-[#17BEFF]/45 bg-[var(--bg-surface-solid)] space-y-4 text-center">
          <h1 className="text-xl font-extrabold">{d.security.elevateTitle}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{d.security.elevateDesc}</p>
          <button
            type="button"
            onClick={() => navigate(`/account/security?next=${nextTarget}`)}
            className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
          >
            {d.guards.setupMfaBtn}
          </button>
        </section>
      </div>
    );
  }

  return <>{children}</>;
};
