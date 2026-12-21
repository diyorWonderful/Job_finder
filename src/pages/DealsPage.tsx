import React, { useEffect, useState } from 'react';
import { ArrowRight, CalendarClock } from 'lucide-react';
import { fetchMyApplications } from '../api/applications';
import { getCurrentUserWithProfile } from '../api/auth';
import { createDealRpc, fetchMyDeals } from '../api/deals';
import { RequireAuth } from '../components/RouteGuards';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { translateDbError } from '../lib/dbErrors';
import { formatDeadlineWithTz, formatShortDate } from '../lib/formatters';
import { isSupabaseConfigured } from '../lib/supabase';
import type { ApplicationWithDetails, DealWithDetails } from '../types/db';
import { useRouter } from '../utils/router';

const DealsPageInner: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const p = getPlatformDict(lang);

  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [deals, setDeals] = useState<DealWithDetails[]>([]);
  const [apps, setApps] = useState<ApplicationWithDetails[]>([]);
  const [error, setError] = useState('');
  const [startingAppId, setStartingAppId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const auth = await getCurrentUserWithProfile();
      if (!auth?.user) {
        setIsSignedIn(false);
        return;
      }
      setIsSignedIn(true);
      const [dealRows, appRows] = await Promise.all([fetchMyDeals(), fetchMyApplications()]);
      setDeals(dealRows);
      setApps(appRows);
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!configured) return;
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured]);

  const handleStartDeal = async (applicationId: string) => {
    setError('');
    setStartingAppId(applicationId);
    try {
      const newDealId = await createDealRpc(applicationId);
      if (newDealId) {
        navigate(`/deals/${encodeURIComponent(newDealId)}`);
      } else {
        await loadData();
      }
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setStartingAppId(null);
    }
  };

  const dealAppIds = new Set(deals.map((d) => d.application_id));

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1040px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/jobs')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {p.jobs.backToJobs}
        </button>

        <h1 className="jf-fade-up mt-2 display-section text-[var(--text-primary)]">
          {p.deals.title}
        </h1>
        <p className="jf-fade-up mt-2 text-base text-[var(--text-secondary)]">
          {p.deals.subtitle}
        </p>

        {!configured ? (
          <section className="jf-fade-up mt-8 p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
              {p.common.unavailableTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.common.unavailableDesc}</p>
          </section>
        ) : loading ? (
          <div className="mt-8 space-y-4">
            <div className="jf-skeleton h-28 rounded-[20px]" />
            <div className="jf-skeleton h-28 rounded-[20px]" />
          </div>
        ) : !isSignedIn ? (
          <section className="jf-fade-up mt-8 p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
              {p.deals.loginRequiredTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.deals.loginRequiredDesc}</p>
            <button
              type="button"
              onClick={() => navigate('/login?next=/deals')}
              className="mt-5 min-h-[44px] px-6 py-2.5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold"
            >
              {p.common.loginLink}
            </button>
          </section>
        ) : (
          <div className="mt-8 space-y-10">
            {error && (
              <div
                role="alert"
                className="p-4 rounded-[14px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 text-sm font-semibold text-[var(--text-primary)]"
              >
                {error}
              </div>
            )}

            {/* Deals list */}
            <section className="jf-fade-up">
              <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
                {p.deals.dealsSectionTitle}
              </h2>

              {deals.length === 0 ? (
                <p className="mt-4 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--text-secondary)]">
                  {p.deals.emptyDeals}
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {deals.map((d) => {
                    const vTitle =
                      lang === 'uz'
                        ? d.application?.vacancy?.title_uz || d.application?.vacancy?.title_ru
                        : d.application?.vacancy?.title_ru;
                    const detailHref = `/deals/${encodeURIComponent(d.id)}`;

                    return (
                      <article
                        key={d.id}
                        className="p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="px-3 py-1 rounded-full bg-[#17BEFF]/15 border border-[#17BEFF]/40 text-xs font-bold text-[#17BEFF]">
                              {p.dealStatuses[d.status]}
                            </span>
                            <span className="text-xs font-semibold text-[var(--text-muted)]">
                              {d.deadline_confirmed
                                ? p.deals.deadlineConfirmed
                                : d.deadline_at
                                  ? p.deals.deadlinePending
                                  : ''}
                            </span>
                          </div>

                          <h3 className="mt-3 text-lg font-extrabold text-[var(--text-primary)]">
                            {vTitle || d.id.slice(0, 8)}
                          </h3>

                          {d.deadline_at && (
                            <p className="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
                              <CalendarClock className="w-4 h-4 text-[#17BEFF] shrink-0" aria-hidden="true" />
                              <span>{formatDeadlineWithTz(d.deadline_at, lang)}</span>
                            </p>
                          )}
                        </div>

                        <a
                          href={detailHref}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(detailHref);
                          }}
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full bg-[#0A63FF]/15 hover:bg-[#0A63FF] border border-[#0A63FF]/40 text-sm font-bold text-[var(--text-primary)] hover:text-white transition-colors self-start"
                        >
                          <span>{p.deals.openDeal}</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </a>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Applications list */}
            <section className="jf-fade-up">
              <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
                {p.deals.appsSectionTitle}
              </h2>

              {apps.length === 0 ? (
                <p className="mt-4 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--text-secondary)]">
                  {p.deals.emptyApps}
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {apps.map((app) => {
                    const vTitle =
                      lang === 'uz'
                        ? app.vacancy?.title_uz || app.vacancy?.title_ru
                        : app.vacancy?.title_ru;
                    const canStartDeal = app.status === 'accepted' && !dealAppIds.has(app.id);

                    return (
                      <div
                        key={app.id}
                        className="p-5 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs font-bold text-[#17BEFF]">
                              {p.appStatuses[app.status]}
                            </span>
                            {app.created_at && (
                              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                                {formatShortDate(app.created_at, lang)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-base font-bold text-[var(--text-primary)] truncate">
                            {vTitle || app.vacancy_id}
                          </p>
                          <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">
                            {app.message}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {canStartDeal && (
                            <button
                              type="button"
                              disabled={startingAppId === app.id}
                              onClick={() => void handleStartDeal(app.id)}
                              className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-xs sm:text-sm font-extrabold disabled:opacity-50"
                            >
                              {startingAppId === app.id ? p.common.loading : p.deals.startDeal}
                            </button>
                          )}
                          {app.vacancy?.slug && (
                            <a
                              href={`/jobs/${encodeURIComponent(app.vacancy.slug)}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/jobs/${encodeURIComponent(app.vacancy!.slug)}`);
                              }}
                              className="min-h-[44px] px-4 inline-flex items-center rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                            >
                              {p.jobs.detailsBtn}
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export const DealsPage: React.FC = () => (
  <RequireAuth>
    <DealsPageInner />
  </RequireAuth>
);

export default DealsPage;
