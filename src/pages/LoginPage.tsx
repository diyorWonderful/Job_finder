import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import {
  acceptTermsRpc,
  claimStaffInviteRpc,
  signInWithPassword,
  signOut,
} from '../api/auth';
import { setDynamicMeta } from '../components/SeoHead';
import { useI18n } from '../i18n';
import { CURRENT_TERMS_VERSION, getAuthDict } from '../i18n/auth';
import { getPlatformDict } from '../i18n/platform';
import { refreshAuthSession, useAuthSession } from '../lib/authStore';
import { translateDbError } from '../lib/dbErrors';
import {
  CLIENT_LOGIN_COOLDOWN_MS,
  CLIENT_LOGIN_MAX_ATTEMPTS,
  computeRemainingCooldownSec,
  validateEmailFormat,
} from '../lib/passwordPolicy';
import { canAccessAdmin } from '../lib/roles';
import type { UserRole } from '../types/db';
import { sanitizeNextPath, useRouter } from '../utils/router';

export const LoginPage: React.FC<{ nextPath?: string }> = ({ nextPath = '/account' }) => {
  const { lang } = useI18n();
  const { navigate, search } = useRouter();
  const d = getAuthDict(lang);
  const p = getPlatformDict(lang);
  const { configured, loading, user, profile, refresh } = useAuthSession();

  const safeNext = sanitizeNextPath(nextPath, '/account');
  const sessionExpired = new URLSearchParams(search).get('reason') === 'timeout';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice] = useState(sessionExpired ? d.login.sessionExpired : '');

  // Client-side lockout pause after 5 failed attempts (server rate limit remains authoritative)
  const [failedCount, setFailedCount] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [lockoutSec, setLockoutSec] = useState(0);

  // Post-login onboarding: terms & invite claim
  const [isAdult, setIsAdult] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsBusy, setTermsBusy] = useState(false);
  const [termsErr, setTermsErr] = useState('');
  const [adultBlocked, setAdultBlocked] = useState(false);
  const [claimedRole, setClaimedRole] = useState<UserRole | null>(null);
  const inviteCheckedForRef = useRef<string | null>(null);
  const fromSubmitRef = useRef(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const pwdRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDynamicMeta(d.login.metaTitle, d.login.metaDesc);
  }, [d.login.metaTitle, d.login.metaDesc]);

  useEffect(() => {
    if (!lockoutUntil) {
      setLockoutSec(0);
      return;
    }
    const tick = () => {
      const sec = computeRemainingCooldownSec(lockoutUntil);
      setLockoutSec(sec);
      if (sec <= 0) {
        setLockoutUntil(null);
        setFailedCount(0);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lockoutUntil]);

  // Auto-claim staff invite once per authenticated session after terms are accepted
  useEffect(() => {
    if (!user || !profile || !profile.terms_accepted_at) return;
    if (inviteCheckedForRef.current === user.id) return;
    inviteCheckedForRef.current = user.id;

    let cancelled = false;
    claimStaffInviteRpc()
      .then(async (result) => {
        if (cancelled) return;
        if (result && result !== 'NO_INVITE' && result !== profile.role) {
          setClaimedRole(result as UserRole);
          await refresh();
        } else if (fromSubmitRef.current) {
          fromSubmitRef.current = false;
          navigate(safeNext);
        }
      })
      .catch(() => {
        if (!cancelled && fromSubmitRef.current) {
          fromSubmitRef.current = false;
          navigate(safeNext);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, profile, refresh, navigate, safeNext]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (lockoutSec > 0) return;

    if (!validateEmailFormat(email)) {
      setError(d.common.invalidEmail);
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setError(d.login.neutralError);
      pwdRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await signInWithPassword(email.trim(), password);
      setFailedCount(0);
      setLockoutUntil(null);
      fromSubmitRef.current = true;
      await refreshAuthSession();
    } catch {
      const nextCount = failedCount + 1;
      setFailedCount(nextCount);
      if (nextCount >= CLIENT_LOGIN_MAX_ATTEMPTS) {
        setLockoutUntil(Date.now() + CLIENT_LOGIN_COOLDOWN_MS);
      }
      // Neutral message prevents revealing whether e-mail exists or is unconfirmed
      setError(d.login.neutralError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptTerms = async (e: React.FormEvent) => {
    e.preventDefault();
    setTermsErr('');
    setAdultBlocked(false);

    if (!isAdult) {
      setAdultBlocked(true);
      return;
    }
    if (!acceptedTerms) {
      setTermsErr(d.register.termsRequiredMsg);
      return;
    }

    setTermsBusy(true);
    try {
      await acceptTermsRpc(CURRENT_TERMS_VERSION, true);
      fromSubmitRef.current = true;
      await refresh();
    } catch (err) {
      setTermsErr(translateDbError(err, lang));
    } finally {
      setTermsBusy(false);
    }
  };

  const handleLogout = async () => {
    inviteCheckedForRef.current = null;
    setClaimedRole(null);
    await signOut();
  };

  const needsTermsStep = Boolean(user && profile && !profile.terms_accepted_at);

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[480px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {d.common.backHome}
        </button>

        <h1 className="jf-fade-up mt-3 display-section text-[var(--text-primary)]">
          {d.login.title}
        </h1>
        <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          {d.login.subtitle}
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
        ) : needsTermsStep ? (
          <form
            onSubmit={handleAcceptTerms}
            className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[#17BEFF]/45 bg-[var(--bg-surface)] space-y-4"
          >
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
              {d.login.termsStepTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">{d.login.termsStepDesc}</p>

            {/* LEGAL: 18+ confirmation */}
            <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={isAdult}
                onChange={(e) => {
                  setIsAdult(e.target.checked);
                  if (e.target.checked) setAdultBlocked(false);
                }}
                className="mt-1 h-5 w-5 accent-[#17BEFF] shrink-0"
              />
              <span className="text-sm text-[var(--text-primary)]">{d.register.adultLabel}</span>
            </label>

            {adultBlocked && (
              <p
                role="status"
                aria-live="polite"
                className="p-3 rounded-[12px] border border-[#17BEFF]/45 bg-[#17BEFF]/10 text-xs sm:text-sm text-[var(--text-primary)]"
              >
                {d.register.adultBlockedMsg}
              </p>
            )}

            {/* LEGAL: terms & privacy consent */}
            <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1 h-5 w-5 accent-[#17BEFF] shrink-0"
              />
              <span className="text-sm text-[var(--text-secondary)]">
                {d.register.termsPrefix}
                <a
                  href="/rules"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/rules');
                  }}
                  className="text-[#17BEFF] font-semibold hover:underline"
                >
                  {d.register.termsRules}
                </a>
                {d.register.termsAnd}
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/privacy');
                  }}
                  className="text-[#17BEFF] font-semibold hover:underline"
                >
                  {d.register.termsPrivacy}
                </a>
              </span>
            </label>

            {termsErr && (
              <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                {termsErr}
              </p>
            )}

            <button
              type="submit"
              disabled={termsBusy}
              className="w-full min-h-[44px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {termsBusy ? d.common.saving : d.login.termsStepSubmit}
            </button>
          </form>
        ) : user ? (
          <section className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
            {claimedRole && (
              <div
                role="status"
                aria-live="polite"
                className="p-4 rounded-[16px] border border-[#17BEFF]/55 bg-[#17BEFF]/12 space-y-2.5"
              >
                <div className="flex items-center gap-2 text-[#17BEFF] font-extrabold text-sm">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  <span>{d.login.inviteClaimedTitle(d.common.roles[claimedRole] ?? claimedRole)}</span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-primary)]">
                  {d.login.inviteClaimedBody}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('/account/security?next=/admin')}
                    className="min-h-[44px] px-4 rounded-full bg-[#17BEFF] text-[#020F4A] text-xs sm:text-sm font-extrabold"
                  >
                    {d.login.inviteSetupMfaBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="min-h-[44px] px-4 rounded-full border border-[var(--border-strong)] text-xs sm:text-sm font-bold text-[var(--text-primary)]"
                  >
                    {d.login.inviteGoAdminBtn}
                  </button>
                </div>
              </div>
            )}

            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {d.login.signedInTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">{user.email}</p>
            {profile?.role && (
              <p className="text-xs font-bold text-[#17BEFF]">
                {d.login.roleLabel}: {d.common.roles[profile.role] ?? profile.role}
              </p>
            )}
            <div className="pt-2 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/account')}
                className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
              >
                {d.login.goAccount}
              </button>
              <button
                type="button"
                onClick={() => navigate('/deals')}
                className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] text-sm font-bold text-[var(--text-primary)]"
              >
                {d.login.goDeals}
              </button>
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] text-sm font-bold text-[var(--text-primary)]"
              >
                {d.login.goJobs}
              </button>
              {canAccessAdmin(profile?.role) && (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="min-h-[44px] px-5 rounded-full bg-[#0A63FF] text-white text-sm font-bold"
                >
                  {d.login.goAdmin}
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)]"
              >
                {d.login.signOut}
              </button>
            </div>
          </section>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
          >
            {notice && (
              <p
                role="status"
                aria-live="polite"
                className="p-3.5 rounded-[12px] border border-[#17BEFF]/50 bg-[#17BEFF]/12 text-xs sm:text-sm font-semibold text-[var(--text-primary)]"
              >
                {notice}
              </p>
            )}

            <label className="block">
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                {d.common.emailLabel}
              </span>
              <input
                ref={emailRef}
                type="email"
                required
                autoComplete="email"
                placeholder={d.common.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
              />
            </label>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="login-password" className="block text-sm font-semibold text-[var(--text-primary)]">
                  {d.common.passwordLabel}
                </label>
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-xs font-bold text-[#17BEFF] hover:underline min-h-[32px]"
                >
                  {d.login.forgotLink}
                </button>
              </div>
              <div className="relative mt-1.5">
                <input
                  ref={pwdRef}
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] pl-4 pr-12 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? d.common.hidePassword : d.common.showPassword}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {lockoutSec > 0 && (
              <p role="alert" aria-live="polite" className="text-sm font-semibold text-[#F59E0B]">
                {d.login.lockoutMsg(lockoutSec)}
              </p>
            )}

            {error && (
              <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || lockoutSec > 0}
              className="w-full min-h-[44px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {submitting
                ? d.common.loading
                : lockoutSec > 0
                  ? d.common.cooldownMsg(lockoutSec)
                  : d.login.submit}
            </button>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="min-h-[44px] text-sm font-bold text-[#17BEFF] hover:underline"
              >
                {d.login.registerLink}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
