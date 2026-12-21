import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  enrollTotpFactor,
  listTotpFactors,
  verifyTotpFactor,
  type EnrolledTotpFactor,
  type TotpFactorSummary,
} from '../../api/auth';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { translateDbError } from '../../lib/dbErrors';

interface AdminMfaGateProps {
  onVerified: () => void;
  onSignOut: () => void;
}

export const AdminMfaGate: React.FC<AdminMfaGateProps> = ({ onVerified, onSignOut }) => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);

  const [loading, setLoading] = useState(true);
  const [factors, setFactors] = useState<TotpFactorSummary[]>([]);
  const [enrolled, setEnrolled] = useState<EnrolledTotpFactor | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listTotpFactors()
      .then((rows) => setFactors(rows.filter((f) => f.status === 'verified')))
      .catch((err) => setError(translateDbError(err, lang)))
      .finally(() => setLoading(false));
  }, [lang]);

  const handleEnroll = async () => {
    setError('');
    setBusy(true);
    try {
      const data = await enrollTotpFactor('JobFinder Admin');
      setEnrolled(data);
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetFactorId = enrolled?.id ?? factors[0]?.id;
    if (!targetFactorId) return;
    setError('');
    setBusy(true);
    try {
      await verifyTotpFactor(targetFactorId, code);
      onVerified();
    } catch {
      setError(a.mfa.invalidCode);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-page)] text-[var(--text-primary)]">
      <section className="w-full max-w-[460px] p-6 sm:p-8 rounded-[20px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#17BEFF]/15 border border-[#17BEFF]/40 flex items-center justify-center text-[#17BEFF]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold">{a.mfa.title}</h1>
            <p className="text-xs text-[var(--text-muted)]">{a.mfa.subtitle}</p>
          </div>
        </div>

        {loading ? (
          <div className="jf-skeleton h-32 rounded-[14px]" />
        ) : factors.length === 0 && !enrolled ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">{a.mfa.enrollDesc}</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleEnroll()}
              className="w-full min-h-[44px] rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {busy ? a.common.loading : a.mfa.enrollBtn}
            </button>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            {enrolled && (
              <div className="p-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-page)] space-y-3 text-center">
                <p className="text-xs font-bold text-[var(--text-primary)]">{a.mfa.enrollTitle}</p>
                {enrolled.qrCode && (
                  <img
                    src={enrolled.qrCode}
                    alt="TOTP QR"
                    width={180}
                    height={180}
                    className="mx-auto w-44 h-44 bg-white p-2 rounded-[10px]"
                  />
                )}
                <div className="text-xs text-[var(--text-secondary)] break-all">
                  <span className="font-bold">{a.mfa.secretLabel}: </span>
                  <code className="font-mono">{enrolled.secret}</code>
                </div>
              </div>
            )}

            <label className="block">
              <span className="block text-sm font-semibold">{a.mfa.codeLabel}</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-center text-lg font-mono tracking-widest"
              />
            </label>

            {error && (
              <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className="w-full min-h-[44px] rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {busy ? a.common.loading : a.mfa.verifyBtn}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[44px] rounded-full border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {a.signOut}
        </button>
      </section>
    </div>
  );
};
