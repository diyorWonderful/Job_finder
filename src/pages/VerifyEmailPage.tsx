import React, { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { resendVerificationEmail } from '../api/auth';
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

export const VerifyEmailPage: React.FC<{ initialEmail?: string }> = ({ initialEmail = '' }) => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const p = getPlatformDict(lang);
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    setDynamicMeta(d.verify.metaTitle, d.verify.metaDesc);
  }, [d.verify.metaTitle, d.verify.metaDesc]);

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

  const handleResend = async (e: React.FormEvent) => {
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
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
      await resendVerificationEmail(email.trim(), redirectTo);
    } catch {
      // Neutral anti-enumeration behavior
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

        <div className="jf-fade-up mt-4 p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
          <div className="w-11 h-11 rounded-full bg-[#17BEFF]/15 text-[#17BEFF] flex items-center justify-center">
            <Mail className="w-5 h-5" aria-hidden="true" />
          </div>

          <h1 className="display-section text-[var(--text-primary)]">{d.verify.title}</h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)]">{d.verify.subtitle}</p>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">{d.verify.spamHint}</p>

          {!configured ? (
            <p className="p-3.5 rounded-[12px] border border-[var(--border-subtle)] text-sm text-[var(--text-secondary)]">
              {p.common.unavailableDesc}
            </p>
          ) : (
            <form onSubmit={handleResend} className="pt-2 space-y-3.5">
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
                  className="p-3 rounded-[12px] border border-[#17BEFF]/45 bg-[#17BEFF]/10 text-xs sm:text-sm font-semibold text-[var(--text-primary)]"
                >
                  {d.verify.resendSent}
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
                    : d.verify.resendBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmailPage;
