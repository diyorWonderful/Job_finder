import React, { useState } from 'react';
import { CheckCircle2, Copy, ShieldCheck } from 'lucide-react';
import {
  enrollTotpFactor,
  verifyTotpFactor,
  type EnrolledTotpFactor,
} from '../api/auth';
import { RequireAuth } from '../components/RouteGuards';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { useAuthSession } from '../lib/authStore';
import { translateDbError } from '../lib/dbErrors';
import { sanitizeNextPath, useRouter } from '../utils/router';
import { AccountNavTabs } from './AccountPage';

const AccountSecurityInner: React.FC = () => {
  const { lang } = useI18n();
  const { navigate, search } = useRouter();
  const d = getAuthDict(lang);
  const { mfa, totpFactors, refresh } = useAuthSession();

  const rawNext = new URLSearchParams(search).get('next');
  const nextPath = rawNext ? sanitizeNextPath(rawNext, '/account') : null;

  const verifiedFactors = totpFactors.filter((f) => f.status === 'verified');
  const isAal2 = mfa?.currentLevel === 'aal2';

  const [enrolled, setEnrolled] = useState<EnrolledTotpFactor | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [verifiedMsg, setVerifiedMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // VERIFY: Supabase JS v2 MFA enroll TOTP API (requires TOTP enabled in Dashboard)
  const handleEnroll = async () => {
    setError('');
    setVerifiedMsg('');
    setBusy(true);
    try {
      const factor = await enrollTotpFactor('JobFinder Account');
      setEnrolled(factor);
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  // VERIFY: Supabase JS v2 MFA challengeAndVerify API
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = enrolled?.id ?? verifiedFactors[0]?.id;
    if (!targetId) return;
    setError('');
    setVerifiedMsg('');
    setBusy(true);
    try {
      await verifyTotpFactor(targetId, code);
      setEnrolled(null);
      setCode('');
      setVerifiedMsg(d.security.verifiedSuccess);
      await refresh();
    } catch {
      setError(d.security.invalidCode);
    } finally {
      setBusy(false);
    }
  };

  const handleCopySecret = async () => {
    if (!enrolled?.secret) return;
    try {
      await navigator.clipboard.writeText(enrolled.secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[820px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/account')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {d.common.backHome}
        </button>

        <h1 className="jf-fade-up mt-3 display-section text-[var(--text-primary)]">
          {d.security.title}
        </h1>
        <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          {d.security.subtitle}
        </p>

        <AccountNavTabs active="security" />

        <div className="mt-6 grid grid-cols-1 gap-5">
          {/* Current AAL & Factors */}
          <section className="jf-fade-up p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck
                  className={`w-5 h-5 ${isAal2 ? 'text-[#10B981]' : 'text-[#17BEFF]'}`}
                  aria-hidden="true"
                />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {d.security.aalLabel}:
                </span>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                  isAal2
                    ? 'bg-[#10B981]/15 text-[#10B981]'
                    : 'bg-[#17BEFF]/15 text-[#17BEFF]'
                }`}
              >
                {isAal2 ? d.security.aal2 : d.security.aal1}
              </span>
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {d.security.factorsTitle}
              </h2>
              {verifiedFactors.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">{d.security.noFactors}</p>
              ) : (
                <ul className="space-y-2">
                  {verifiedFactors.map((f) => (
                    <li
                      key={f.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                    >
                      <span className="font-semibold text-[var(--text-primary)]">
                        {f.friendlyName || 'TOTP'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-bold">
                        {d.security.verifiedBadge}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {verifiedMsg && (
              <div
                role="status"
                aria-live="polite"
                className="p-3.5 rounded-[12px] border border-[#10B981]/45 bg-[#10B981]/10 flex flex-wrap items-center justify-between gap-3"
              >
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[#10B981]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {verifiedMsg}
                </span>
                {nextPath && (
                  <button
                    type="button"
                    onClick={() => navigate(nextPath)}
                    className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
                  >
                    {d.security.continueBtn}
                  </button>
                )}
              </div>
            )}

            {/* Enroll wizard when no verified factor yet */}
            {verifiedFactors.length === 0 && !enrolled && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleEnroll()}
                className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
              >
                {busy ? d.common.loading : d.security.enrollBtn}
              </button>
            )}

            {/* Verify form for newly enrolled OR existing factor when session is aal1 */}
            {(enrolled || (verifiedFactors.length > 0 && !isAal2)) && (
              <form onSubmit={handleVerify} className="pt-2 space-y-4">
                {enrolled && (
                  <div className="p-5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-page)] space-y-3 text-center">
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {d.security.enrollScanTitle}
                    </p>
                    {enrolled.qrCode && (
                      <img
                        src={enrolled.qrCode}
                        alt="TOTP QR"
                        width={180}
                        height={180}
                        className="mx-auto w-44 h-44 bg-white p-2 rounded-[10px]"
                      />
                    )}
                    <div className="text-xs text-[var(--text-secondary)] space-y-2">
                      <p className="font-bold">{d.security.secretLabel}:</p>
                      <code className="block font-mono break-all text-[var(--text-primary)]">
                        {enrolled.secret}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopySecret()}
                        className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] inline-flex items-center gap-2 text-xs font-bold"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{copied ? d.common.copied : d.common.copySecret}</span>
                      </button>
                    </div>
                  </div>
                )}

                {!enrolled && (
                  <p className="text-sm text-[var(--text-secondary)]">{d.security.elevateDesc}</p>
                )}

                <label className="block max-w-[260px]">
                  <span className="block text-sm font-semibold text-[var(--text-primary)]">
                    {d.security.codeLabel}
                  </span>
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
                    className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-center text-lg font-mono tracking-widest text-[var(--text-primary)]"
                  />
                </label>

                {error && <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">{error}</p>}

                <button
                  type="submit"
                  disabled={busy || code.length !== 6}
                  className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
                >
                  {busy ? d.common.loading : d.security.verifyBtn}
                </button>
              </form>
            )}

            {isAal2 && nextPath && !verifiedMsg && (
              <button
                type="button"
                onClick={() => navigate(nextPath)}
                className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
              >
                {d.security.continueBtn}
              </button>
            )}
          </section>

          {/* Checklist & recovery note */}
          <section className="jf-fade-up p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {d.security.checklistTitle}
            </h2>
            <ul className="space-y-1.5 text-sm text-[var(--text-secondary)] list-disc pl-5">
              {d.security.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="pt-2 text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)]">
              {d.security.lostDeviceNote}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export const AccountSecurityPage: React.FC = () => (
  <RequireAuth>
    <AccountSecurityInner />
  </RequireAuth>
);

export default AccountSecurityPage;
