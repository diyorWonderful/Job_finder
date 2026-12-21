import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { updateUserPassword } from '../api/auth';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { setDynamicMeta } from '../components/SeoHead';
import { AuthInput } from './auth/AuthInput';
import { AuthShell, AuthSuccessCheck } from './auth/AuthShell';
import { FeatureSoon } from './shared/FeatureSoon';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { clearRecoveryFlag, useAuthSession } from '../lib/authStore';
import { translateDbError } from '../lib/dbErrors';
import { evaluatePasswordStrength } from '../lib/passwordPolicy';
import { useRouter } from '../utils/router';

export const ResetPasswordPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const { configured, loading, user, recoveryActive } = useAuthSession();

  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [done, setDone] = useState(false);
  const pwdRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDynamicMeta(d.reset.metaTitle, d.reset.metaDesc);
  }, [d.reset.metaTitle, d.reset.metaDesc]);

  const canReset = Boolean(user || recoveryActive);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const check = evaluatePasswordStrength(password, user?.email);
    if (!check.valid) {
      setError(d.common.passwordHint);
      setShakeKey((k) => k + 1);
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
      setShakeKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={d.reset.title}
      subtitle={d.reset.subtitle}
      backLabel={d.common.backLogin}
      onBack={() => navigate('/login')}
    >
      {!configured ? (
        <FeatureSoon variant="auth" compact />
      ) : loading ? (
        <div className="jf-skeleton h-40 rounded-[16px]" />
      ) : done ? (
        <div role="status" aria-live="polite" className="space-y-4">
          <AuthSuccessCheck />
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
            {d.reset.successTitle}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">{d.reset.successBody}</p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="min-h-[48px] px-6 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold"
          >
            {d.login.submit}
          </button>
        </div>
      ) : !canReset ? (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
            {d.reset.noSessionTitle}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">{d.reset.noSessionBody}</p>
          <button
            type="button"
            onClick={() => navigate('/forgot-password')}
            className="min-h-[48px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
          >
            {d.reset.requestNewLink}
          </button>
        </div>
      ) : (
        <form
          key={shakeKey}
          noValidate
          onSubmit={handleSubmit}
          className={`space-y-4 ${error ? 'jf-auth-shake' : ''}`}
        >
          <div>
            <AuthInput
              ref={pwdRef}
              label={d.common.newPasswordLabel}
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              value={password}
              onChange={(v) => {
                setPassword(v);
                setError('');
              }}
              error={error}
              showPasswordLabel={d.common.showPassword}
              hidePasswordLabel={d.common.hidePassword}
            />
            <PasswordStrengthMeter password={password} email={user?.email} dict={d} />
          </div>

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

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
          >
            {busy ? d.common.saving : d.reset.submit}
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPasswordPage;
