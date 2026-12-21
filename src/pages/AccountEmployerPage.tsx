import React, { useEffect, useState } from 'react';
import { BriefcaseBusiness } from 'lucide-react';
import { fetchMyEmployerRequests, requestEmployerAccessRpc } from '../api/auth';
import { RequireAuth } from '../components/RouteGuards';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { useAuthSession } from '../lib/authStore';
import { translateDbError } from '../lib/dbErrors';
import { formatShortDate } from '../lib/formatters';
import { hasMinRole } from '../lib/roles';
import type { EmployerRequest } from '../types/db';
import { useRouter } from '../utils/router';
import { AccountNavTabs } from './AccountPage';

const AccountEmployerInner: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const { profile } = useAuthSession();

  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rows, setRows] = useState<EmployerRequest[]>([]);
  const [loadingRows, setLoadingRows] = useState(true);

  const loadRows = async () => {
    setLoadingRows(true);
    try {
      const data = await fetchMyEmployerRequests();
      setRows(data);
    } catch {
      setRows([]);
    } finally {
      setLoadingRows(false);
    }
  };

  useEffect(() => {
    void loadRows();
  }, []);

  const alreadyEmployer = hasMinRole(profile?.role, 'employer');
  const hasPending = rows.some((r) => r.status === 'pending');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (companyName.trim().length < 2) {
      setError(translateDbError('INVALID_COMPANY', lang));
      return;
    }
    if (website.trim() && !/^https?:\/\//i.test(website.trim())) {
      setError(translateDbError('INVALID_WEBSITE', lang));
      return;
    }
    if (details.trim().length < 10) {
      setError(translateDbError('INVALID_DETAILS', lang));
      return;
    }

    setBusy(true);
    try {
      await requestEmployerAccessRpc({
        companyName,
        website: website.trim() || null,
        details,
      });
      setCompanyName('');
      setWebsite('');
      setDetails('');
      setNotice(d.employer.submittedOk);
      await loadRows();
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setBusy(false);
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
          {d.employer.title}
        </h1>
        <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          {d.employer.subtitle}
        </p>

        <AccountNavTabs active="employer" />

        {alreadyEmployer ? (
          <section className="jf-fade-up mt-6 p-6 rounded-[24px] border border-[#10B981]/50 bg-[var(--bg-surface)] space-y-2">
            <div className="flex items-center gap-2 text-[#10B981] font-extrabold">
              <BriefcaseBusiness className="w-5 h-5" aria-hidden="true" />
              <h2>{d.employer.alreadyActiveTitle}</h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">{d.employer.alreadyActiveDesc}</p>
          </section>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            className="jf-fade-up mt-6 p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {d.employer.formTitle}
            </h2>
            <p className="p-3 rounded-[12px] bg-[#17BEFF]/10 border border-[#17BEFF]/35 text-xs sm:text-sm text-[var(--text-primary)]">
              {d.employer.noteDraftOnly}
            </p>

            <label className="block">
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                {d.employer.companyLabel}
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
              />
            </label>

            <label className="block">
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                {d.employer.websiteLabel}
              </span>
              <input
                type="url"
                placeholder={d.employer.websitePlaceholder}
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
              />
            </label>

            <label className="block">
              <span className="flex items-center justify-between text-sm font-semibold text-[var(--text-primary)]">
                <span>{d.employer.detailsLabel}</span>
                <span className="text-xs text-[var(--text-muted)]">{details.length}/1000</span>
              </span>
              <textarea
                rows={4}
                required
                minLength={10}
                maxLength={1000}
                placeholder={d.employer.detailsPlaceholder}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="mt-1.5 w-full p-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
              />
            </label>

            {error && <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">{error}</p>}
            {notice && <p role="status" aria-live="polite" className="text-sm font-semibold text-[#10B981]">{notice}</p>}

            <button
              type="submit"
              disabled={busy || hasPending}
              className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {busy ? d.common.saving : d.employer.submitBtn}
            </button>
          </form>
        )}

        <section className="jf-fade-up mt-6 p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
            {d.employer.historyTitle}
          </h2>
          {loadingRows ? (
            <div className="jf-skeleton h-20 rounded-[14px]" />
          ) : rows.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">{d.employer.emptyHistory}</p>
          ) : (
            <ul className="space-y-3">
              {rows.map((r) => (
                <li
                  key={r.id}
                  className="p-4 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-page)] space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[var(--text-primary)]">
                      {r.company_name}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                        r.status === 'approved'
                          ? 'bg-[#10B981]/15 text-[#10B981]'
                          : r.status === 'rejected'
                            ? 'bg-[#FF5C7A]/15 text-[#FF5C7A]'
                            : 'bg-[#17BEFF]/15 text-[#17BEFF]'
                      }`}
                    >
                      {d.employer.statuses[r.status]}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {formatShortDate(r.created_at, lang)}
                  </p>
                  <p className="text-sm text-[var(--text-secondary)]">{r.details}</p>
                  {r.review_note && (
                    <p className="text-xs font-semibold text-[var(--text-primary)] pt-1">
                      {r.review_note}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export const AccountEmployerPage: React.FC = () => (
  <RequireAuth>
    <AccountEmployerInner />
  </RequireAuth>
);

export default AccountEmployerPage;
