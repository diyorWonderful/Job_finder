import React, { useEffect, useState } from 'react';
import {
  getCurrentUserWithProfile,
  signInWithMagicLink,
  signInWithPassword,
  signOut,
  signUpWithPassword,
  type AuthSnapshot,
} from '../api/auth';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { translateDbError } from '../lib/dbErrors';
import { canAccessAdmin } from '../lib/roles';
import { isSupabaseConfigured } from '../lib/supabase';
import { sanitizeNextPath, useRouter } from '../utils/router';

export const LoginPage: React.FC<{ nextPath?: string }> = ({ nextPath = '/jobs' }) => {
  const { lang } = useI18n();
  const { navigate, search } = useRouter();
  const p = getPlatformDict(lang);

  const configured = isSupabaseConfigured();
  const safeNext = sanitizeNextPath(nextPath, '/jobs');
  const sessionExpired = new URLSearchParams(search).get('reason') === 'timeout';

  const [tab, setTab] = useState<'password' | 'magic'>('password');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(configured);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(sessionExpired ? p.login.sessionExpired : '');
  const [authSnap, setAuthSnap] = useState<AuthSnapshot | null>(null);

  useEffect(() => {
    if (!configured) return;
    getCurrentUserWithProfile()
      .then((snap) => setAuthSnap(snap))
      .finally(() => setLoading(false));
  }, [configured]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithPassword(email.trim(), password);
        navigate(safeNext);
      } else {
        const res = await signUpWithPassword(email.trim(), password, displayName);
        if (res.needsEmailConfirmation) {
          setNotice(p.login.signUpConfirm);
        } else {
          navigate(safeNext);
        }
      }
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  // VERIFY: убедитесь, что Magic Link включён в Supabase Auth и redirect URL добавлен в allowlist
  const handleMagicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}${safeNext}` : undefined;
      await signInWithMagicLink(email.trim(), redirectTo);
      setNotice(p.login.magicSent);
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    setAuthSnap(null);
  };

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[480px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/jobs')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {p.jobs.backToJobs}
        </button>

        <h1 className="jf-fade-up mt-3 display-section text-[var(--text-primary)]">
          {p.login.title}
        </h1>
        <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          {p.login.subtitle}
        </p>

        {!configured ? (
          <div className="jf-fade-up mt-6 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {p.common.unavailableTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.common.unavailableDesc}</p>
          </div>
        ) : loading ? (
          <div className="mt-6 jf-skeleton h-64 rounded-[24px]" />
        ) : authSnap ? (
          <section className="jf-fade-up mt-6 p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {p.login.signedInTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {authSnap.user.email}
            </p>
            {authSnap.profile?.role && (
              <p className="text-xs font-bold text-[#17BEFF]">
                {p.login.roleLabel}: {authSnap.profile.role}
              </p>
            )}
            <div className="pt-2 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
              >
                {p.jobs.title}
              </button>
              <button
                type="button"
                onClick={() => navigate('/deals')}
                className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] text-sm font-bold text-[var(--text-primary)]"
              >
                {p.common.dealsLink}
              </button>
              {canAccessAdmin(authSnap.profile?.role) && (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="min-h-[44px] px-5 rounded-full bg-[#0A63FF] text-white text-sm font-bold"
                >
                  {p.common.adminLink}
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)]"
              >
                {p.common.logout}
              </button>
            </div>
          </section>
        ) : (
          <section className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-5">
            {notice && (
              <p
                role="status"
                aria-live="polite"
                className="p-3.5 rounded-[12px] border border-[#17BEFF]/50 bg-[#17BEFF]/12 text-xs sm:text-sm font-semibold text-[var(--text-primary)]"
              >
                {notice}
              </p>
            )}

            <div role="tablist" className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'password'}
                onClick={() => {
                  setTab('password');
                  setError('');
                }}
                className={`min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition-colors ${
                  tab === 'password'
                    ? 'bg-[#0A63FF] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p.login.tabPassword}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'magic'}
                onClick={() => {
                  setTab('magic');
                  setError('');
                }}
                className={`min-h-[44px] rounded-full text-xs sm:text-sm font-bold transition-colors ${
                  tab === 'magic'
                    ? 'bg-[#0A63FF] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p.login.tabMagic}
              </button>
            </div>

            {tab === 'password' ? (
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <label className="block">
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">
                      {p.login.nameLabel}
                    </span>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={p.login.namePlaceholder}
                      className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="block text-sm font-semibold text-[var(--text-primary)]">
                    {p.login.emailLabel}
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  />
                </label>

                <label className="block">
                  <span className="block text-sm font-semibold text-[var(--text-primary)]">
                    {p.login.passwordLabel}
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  />
                </label>

                {error && (
                  <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
                >
                  {submitting
                    ? p.common.loading
                    : mode === 'signin'
                      ? p.login.submitSignIn
                      : p.login.submitSignUp}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                      setError('');
                    }}
                    className="min-h-[44px] text-xs sm:text-sm font-bold text-[#17BEFF] hover:underline"
                  >
                    {mode === 'signin' ? p.login.modeSignUp : p.login.modeSignIn}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleMagicSubmit} className="space-y-4">
                <label className="block">
                  <span className="block text-sm font-semibold text-[var(--text-primary)]">
                    {p.login.emailLabel}
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  />
                </label>

                {error && (
                  <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
                >
                  {submitting ? p.common.loading : p.login.submitMagic}
                </button>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
