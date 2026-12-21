import React, { useEffect, useState } from 'react';
import { requestPasswordReset } from '../api/auth';
import { setDynamicMeta } from '../components/SeoHead';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { getPlatformDict } from '../i18n/platform';
import {
  RESEND_COOLDOWN_SEC,
  computeRemainingCooldownSec,
  validateEmailFormat,
} from '../lib/passwordPolicy';
import { isSupabaseConfigured } from '../lib/supabase';
import { useRouter } from '../utils/router';

export const ForgotPasswordPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const p = getPlatformDict(lang);
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    setDynamicMeta(d.forgot.metaTitle, d.forgot.metaDesc);
  }, [d.forgot.metaTitle, d.forgot.metaDesc]);

  useEffect(() => {
    if (!cooldownUntil) {
      setRemaining(0);
      return;
    }
    const tick = () => {
      const sec = computeRemainingCooldownSec(cooldownUntil);
      setRemaining(sec);
      if (sec <= 0) setCooldownUntil(null);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [cooldownUntil]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSent(false);
    if (!validateEmailFormat(email)) {
      setError(d.common.invalidEmail);
      return;
    }
    if (remaining > 0) return;

    setBusy(true);
    try {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;
      await requestPasswordReset(email.trim(), redirectTo);
    } catch {
      // Neutral anti-enumeration message regardless of account existence
    } finally {
      setBusy(false);
      setSent(true);
      setCooldownUntil(Date.now() + RESEND_COOLDOWN_SEC * 1000);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[480px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {d.common.backLogin}
        </button>

        <h1 className="jf-fade-up mt-3 display-section text-[var(--text-primary)]">
          {d.forgot.title}
        </h1>
        <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          {d.forgot.subtitle}
        </p>

        {!configured ? (
          <div className="jf-fade-up mt-6 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {p.common.unavailableTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.common.unavailableDesc}</p>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
          >
            <label className="block">
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                {d.common.emailLabel}
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder={d.common.emailPlaceholder}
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

            {sent && (
              <p
                role="status"
                aria-live="polite"
                className="p-3.5 rounded-[12px] border border-[#17BEFF]/45 bg-[#17BEFF]/10 text-xs sm:text-sm font-semibold text-[var(--text-primary)]"
              >
                {d.forgot.neutralSent}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || remaining > 0}
              className="w-full min-h-[44px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {busy
                ? d.common.loading
                : remaining > 0
                  ? d.common.cooldownMsg(remaining)
                  : d.forgot.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
