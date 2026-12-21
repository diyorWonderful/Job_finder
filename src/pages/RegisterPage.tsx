import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, MailCheck } from 'lucide-react';
import { registerWithEmail } from '../api/auth';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { setDynamicMeta } from '../components/SeoHead';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { getPlatformDict } from '../i18n/platform';
import { evaluatePasswordStrength, validateEmailFormat } from '../lib/passwordPolicy';
import { isSupabaseConfigured } from '../lib/supabase';
import { useRouter } from '../utils/router';

export const RegisterPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const p = getPlatformDict(lang);
  const configured = isSupabaseConfigured();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [isAdult, setIsAdult] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [adultBlocked, setAdultBlocked] = useState(false);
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
    setAdultBlocked(false);

    // Silent honeypot protection against naive bots
    if (honeypot.trim().length > 0) {
      setDone(true);
      return;
    }

    if (!isAdult) {
      setAdultBlocked(true);
      adultRef.current?.focus();
      return;
    }

    if (!validateEmailFormat(email)) {
      setError(d.common.invalidEmail);
      emailRef.current?.focus();
      return;
    }

    const pwdCheck = evaluatePasswordStrength(password, email);
    if (!pwdCheck.valid) {
      setError(d.common.passwordHint);
      pwdRef.current?.focus();
      return;
    }

    if (!acceptedTerms) {
      setError(d.register.termsRequiredMsg);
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
      // VERIFY: ensure Supabase Dashboard -> Auth -> Confirm email is enabled
    } finally {
      setSubmitting(false);
      setDone(true);
    }
  };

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
          {d.register.title}
        </h1>
        <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          {d.register.subtitle}
        </p>

        {!configured ? (
          <div className="jf-fade-up mt-6 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {p.common.unavailableTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.common.unavailableDesc}</p>
          </div>
        ) : done ? (
          <section
            role="status"
            aria-live="polite"
            className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[#17BEFF]/45 bg-[var(--bg-surface)] space-y-4"
          >
            <div className="w-11 h-11 rounded-full bg-[#17BEFF]/15 text-[#17BEFF] flex items-center justify-center">
              <MailCheck className="w-5 h-5" aria-hidden="true" />
            </div>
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
          </section>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
          >
            {/* Off-screen honeypot field for bot filtering */}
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

            <label className="block">
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                {d.common.nameLabel}
              </span>
              <input
                type="text"
                maxLength={60}
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={d.common.namePlaceholder}
                className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
              />
            </label>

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
              <label htmlFor="register-password" className="block text-sm font-semibold text-[var(--text-primary)]">
                {d.common.passwordLabel}
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={pwdRef}
                  id="register-password"
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={10}
                  autoComplete="new-password"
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
                onChange={(e) => setAcceptedTerms(e.target.checked)}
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
              <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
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
      </div>
    </div>
  );
};

export default RegisterPage;
