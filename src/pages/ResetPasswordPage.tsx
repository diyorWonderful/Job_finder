import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { updateUserPassword } from '../api/auth';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { setDynamicMeta } from '../components/SeoHead';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { getPlatformDict } from '../i18n/platform';
import { clearRecoveryFlag, useAuthSession } from '../lib/authStore';
import { translateDbError } from '../lib/dbErrors';
import { evaluatePasswordStrength } from '../lib/passwordPolicy';
import { useRouter } from '../utils/router';

// VERIFY: Supabase triggers `PASSWORD_RECOVERY` auth event when user opens email reset link
export const ResetPasswordPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const p = getPlatformDict(lang);
  const { configured, loading, user, recoveryActive } = useAuthSession();

  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const pwdRef = useRef<HTMLInputElement>(null);

  const canReset = Boolean(user || recoveryActive);

  useEffect(() => {
    setDynamicMeta(d.reset.metaTitle, d.reset.metaDesc);
  }, [d.reset.metaTitle, d.reset.metaDesc]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const check = evaluatePasswordStrength(password, user?.email);
    if (!check.valid) {
      setError(d.common.passwordHint);
      pwdRef.current?.focus();
      return;
    }

    setBusy(true);
    try {
      await updateUserPassword(password);
      clearRecoveryFlag();
      setDone(true);
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setBusy(false);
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
          {d.reset.title}
        </h1>
        <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          {d.reset.subtitle}
        </p>

        {!configured ? (
          <div className="jf-fade-up mt-6 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {p.common.unavailableTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.common.unavailableDesc}</p>
          </div>
        ) : loading ? (
          <div className="mt-6 jf-skeleton h-48 rounded-[24px]" />
        ) : done ? (
          <section
            role="status"
            aria-live="polite"
            className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[#10B981]/50 bg-[var(--bg-surface)] space-y-4"
          >
            <div className="w-11 h-11 rounded-full bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
              {d.reset.successTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">{d.reset.successBody}</p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold"
            >
              {d.login.submit}
            </button>
          </section>
        ) : !canReset ? (
          <section className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {d.reset.noSessionTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">{d.reset.noSessionBody}</p>
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
            >
              {d.reset.requestNewLink}
            </button>
          </section>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            className="jf-fade-up mt-6 p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
          >
            <div>
              <label htmlFor="reset-password" className="block text-sm font-semibold text-[var(--text-primary)]">
                {d.common.newPasswordLabel}
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={pwdRef}
                  id="reset-password"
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
              <PasswordStrengthMeter password={password} email={user?.email} dict={d} />
            </div>

            {error && (
              <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {busy ? d.common.saving : d.reset.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordPage;
