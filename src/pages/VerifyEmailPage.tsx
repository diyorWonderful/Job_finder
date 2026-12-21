import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { resendVerificationEmail } from '../api/auth';
import { setDynamicMeta } from '../components/SeoHead';
import { AuthInput } from './auth/AuthInput';
import { AuthShell, AuthSuccessCheck } from './auth/AuthShell';
import { FeatureSoon } from './shared/FeatureSoon';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { isBackendReady } from '../lib/backendStatus';
import {
  RESEND_COOLDOWN_SEC,
  computeRemainingCooldownSec,
  validateEmailFormat,
} from '../lib/passwordPolicy';
import { useRouter } from '../utils/router';

export const VerifyEmailPage: React.FC<{ initialEmail?: string }> = ({ initialEmail = '' }) => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const configured = isBackendReady();

  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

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
      setShakeKey((k) => k + 1);
      emailRef.current?.focus();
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
    <AuthShell
      title={d.verify.title}
      subtitle={d.verify.subtitle}
      backLabel={d.common.backLogin}
      onBack={() => navigate('/login')}
    >
      {!configured ? (
        <FeatureSoon variant="auth" compact />
      ) : (
        <form
          key={shakeKey}
          noValidate
          onSubmit={handleResend}
          className={`space-y-4 ${error ? 'jf-auth-shake' : ''}`}
        >
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">{d.verify.spamHint}</p>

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
              setError('');
            }}
            error={error}
          />

          {error && (
            <p
              role="alert"
              aria-live="assertive"
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#FF5C7A]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          {sent && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-3 p-3.5 rounded-[14px] border border-[#10B981]/45 bg-[#10B981]/10"
            >
              <div className="shrink-0 scale-75 -m-1.5">
                <AuthSuccessCheck />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                {d.verify.resendSent}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={busy || remaining > 0}
            className="w-full min-h-[48px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
          >
            {busy
              ? d.common.loading
              : remaining > 0
                ? d.common.cooldownMsg(remaining)
                : d.verify.resendBtn}
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export default VerifyEmailPage;
