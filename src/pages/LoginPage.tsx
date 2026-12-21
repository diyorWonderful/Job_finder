import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import {
  acceptTermsRpc,
  claimStaffInviteRpc,
  signInWithPassword,
  signOut,
} from '../api/auth';
import { setDynamicMeta } from '../components/SeoHead';
import { FeatureSoon } from './shared/FeatureSoon';
import { AuthInput } from './auth/AuthInput';
import { AuthShell } from './auth/AuthShell';
import { useI18n } from '../i18n';
import { CURRENT_TERMS_VERSION, getAuthDict } from '../i18n/auth';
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
  const { configured, loading, user, profile, refresh } = useAuthSession();

  const safeNext = sanitizeNextPath(nextPath, '/account');
  const sessionExpired = new URLSearchParams(search).get('reason') === 'timeout';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [emailErr, setEmailErr] = useState('');
  const [pwdErr, setPwdErr] = useState('');
  const [notice] = useState(sessionExpired ? d.login.sessionExpired : '');

  const [failedCount, setFailedCount] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [lockoutSec, setLockoutSec] = useState(0);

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
    setEmailErr('');
    setPwdErr('');

    if (lockoutSec > 0) return;

    if (!validateEmailFormat(email)) {
      setEmailErr(d.common.invalidEmail);
      setShakeKey((k) => k + 1);
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setPwdErr(d.login.neutralError);
      setShakeKey((k) => k + 1);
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
      setError(d.login.neutralError);
      setShakeKey((k) => k + 1);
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
    <AuthShell
      title={d.login.title}
      subtitle={d.login.subtitle}
      backLabel={d.common.backHome}
      onBack={() => navigate('/')}
    >
      {!configured ? (
        <FeatureSoon variant="auth" compact />
      ) : loading ? (
        <div className="jf-skeleton h-52 rounded-[16px]" />
      ) : needsTermsStep ? (
        <form onSubmit={handleAcceptTerms} className="space-y-4">
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
            {d.login.termsStepTitle}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">{d.login.termsStepDesc}</p>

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
            <p
              role="alert"
              aria-live="assertive"
              className="flex items-center gap-2 text-sm font-semibold text-[#FF5C7A]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{termsErr}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={termsBusy}
            className="w-full min-h-[48px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
          >
            {termsBusy ? d.common.saving : d.login.termsStepSubmit}
          </button>
        </form>
      ) : user ? (
        <div className="space-y-4">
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
        </div>
      ) : (
        <form
          key={shakeKey}
          noValidate
          onSubmit={handleSubmit}
          className={`space-y-4 ${error || emailErr || pwdErr ? 'jf-auth-shake' : ''}`}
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

          <AuthInput
            ref={emailRef}
            label={d.common.emailLabel}
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(v) => {
              setEmail(v);
              setEmailErr('');
            }}
            error={emailErr}
          />

          <AuthInput
            ref={pwdRef}
            label={d.common.passwordLabel}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(v) => {
              setPassword(v);
              setPwdErr('');
            }}
            error={pwdErr}
            showPasswordLabel={d.common.showPassword}
            hidePasswordLabel={d.common.hidePassword}
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              className="text-xs font-bold text-[#17BEFF] hover:underline min-h-[36px] rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
            >
              {d.login.forgotLink}
            </button>
          </div>

          {lockoutSec > 0 && (
            <p
              role="alert"
              aria-live="assertive"
              className="flex items-center gap-2 p-3 rounded-[12px] border border-[#F59E0B]/50 bg-[#F59E0B]/10 text-xs sm:text-sm font-semibold text-[#F59E0B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{d.login.lockoutMsg(lockoutSec)}</span>
            </p>
          )}

          {error && (
            <p
              role="alert"
              aria-live="assertive"
              className="flex items-center gap-2 p-3 rounded-[12px] border border-[#FF5C7A]/45 bg-[#FF5C7A]/10 text-xs sm:text-sm font-semibold text-[#FF5C7A]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || lockoutSec > 0}
            className="w-full min-h-[48px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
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
              className="min-h-[44px] text-sm font-bold text-[#17BEFF] hover:underline rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
            >
              {d.login.registerLink}
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
};

export default LoginPage;
