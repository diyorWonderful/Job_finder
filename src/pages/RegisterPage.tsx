import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { registerWithEmail } from '../api/auth';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { setDynamicMeta } from '../components/SeoHead';
import { AuthInput } from './auth/AuthInput';
import { AuthShell, AuthSuccessCheck } from './auth/AuthShell';
import { FeatureSoon } from './shared/FeatureSoon';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { isBackendReady } from '../lib/backendStatus';
import { evaluatePasswordStrength, validateEmailFormat } from '../lib/passwordPolicy';
import { useRouter } from '../utils/router';

export const RegisterPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const configured = isBackendReady();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [emailErr, setEmailErr] = useState('');
  const [pwdErr, setPwdErr] = useState('');
  const [adultBlocked, setAdultBlocked] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [done, setDone] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const pwdRef = useRef<HTMLInputElement>(null);
  const adultRef = useRef<HTMLInputElement>(null);
  const termsRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDynamicMeta(d.register.metaTitle, d.register.metaDesc);
  }, [d.register.metaTitle, d.register.metaDesc]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEmailErr('');
    setPwdErr('');
    setAdultBlocked(false);

    if (honeypot.trim().length > 0) {
      setDone(true);
      return;
    }

    if (!isAdult) {
      setAdultBlocked(true);
      setShakeKey((k) => k + 1);
      adultRef.current?.focus();
      return;
    }

    if (!validateEmailFormat(email)) {
      setEmailErr(d.common.invalidEmail);
      setShakeKey((k) => k + 1);
      emailRef.current?.focus();
      return;
    }

    const pwdCheck = evaluatePasswordStrength(password, email);
    if (!pwdCheck.valid) {
      setPwdErr(d.common.passwordHint);
      setShakeKey((k) => k + 1);
      pwdRef.current?.focus();
      return;
    }

    if (!acceptedTerms) {
      setError(d.register.termsRequiredMsg);
      setShakeKey((k) => k + 1);
      termsRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
      await registerWithEmail({
        email: email.trim(),
        password,
        displayName,
        locale: lang,
        emailRedirectTo: redirectTo,
      });
    } catch {
      // Anti-enumeration: always show the same neutral confirmation message
    } finally {
      setSubmitting(false);
      setDone(true);
    }
  };

  return (
    <AuthShell
      title={d.register.title}
      subtitle={d.register.subtitle}
      backLabel={d.common.backHome}
      onBack={() => navigate('/')}
    >
      {!configured ? (
        <FeatureSoon variant="auth" compact />
      ) : done ? (
        <div role="status" aria-live="polite" className="space-y-4">
          <AuthSuccessCheck />
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
            {d.register.neutralSuccessTitle}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {d.register.neutralSuccessBody}
          </p>
          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`)}
              className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold"
            >
              {d.register.goVerify}
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] text-sm font-bold text-[var(--text-primary)]"
            >
              {d.common.backLogin}
            </button>
          </div>
        </div>
      ) : (
        <form
          key={shakeKey}
          noValidate
          onSubmit={handleSubmit}
          className={`space-y-4 ${error || emailErr || pwdErr || adultBlocked ? 'jf-auth-shake' : ''}`}
        >
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              Website
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </label>
          </div>

          <AuthInput
            label={d.common.nameLabel}
            type="text"
            autoComplete="name"
            maxLength={60}
            value={displayName}
            onChange={setDisplayName}
          />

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

          <div>
            <AuthInput
              ref={pwdRef}
              label={d.common.passwordLabel}
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              value={password}
              onChange={(v) => {
                setPassword(v);
                setPwdErr('');
              }}
              error={pwdErr}
              showPasswordLabel={d.common.showPassword}
              hidePasswordLabel={d.common.hidePassword}
            />
            <PasswordStrengthMeter password={password} email={email} dict={d} />
          </div>

          {/* LEGAL: 18+ confirmation without collecting date of birth */}
          <label className="flex items-start gap-3 min-h-[44px] pt-1 cursor-pointer">
            <input
              ref={adultRef}
              type="checkbox"
              checked={isAdult}
              onChange={(e) => {
                setIsAdult(e.target.checked);
                if (e.target.checked) setAdultBlocked(false);
              }}
              className="mt-1 h-5 w-5 accent-[#17BEFF] shrink-0"
            />
            <span className="text-sm text-[var(--text-primary)] leading-snug">
              {d.register.adultLabel}
            </span>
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

          {/* LEGAL: consent to rules and privacy policy */}
          <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
            <input
              ref={termsRef}
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked);
                if (e.target.checked) setError('');
              }}
              className="mt-1 h-5 w-5 accent-[#17BEFF] shrink-0"
            />
            <span className="text-sm text-[var(--text-secondary)] leading-snug">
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
            disabled={submitting}
            className="w-full min-h-[48px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
          >
            {submitting ? d.common.loading : d.register.submit}
          </button>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="min-h-[44px] text-sm font-bold text-[#17BEFF] hover:underline"
            >
              {d.register.haveAccount}
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
};

export default RegisterPage;
