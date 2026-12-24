import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, Building2, Calendar, ExternalLink, Flag, MapPin, ShieldCheck } from 'lucide-react';
import { fetchMyApplicationForVacancy, submitApplication } from '../api/applications';
import { getCurrentUserWithProfile } from '../api/auth';
import { fetchVacancyBySlug } from '../api/vacancies';
import { ReportModal } from '../components/ReportModal';
import { setDynamicMeta, setJobPostingJsonLd } from '../components/SeoHead';
import { INDEXING_ENABLED, SITE_URL } from '../config/site';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { translateDbError } from '../lib/dbErrors';
import { formatSalaryRange, formatShortDate } from '../lib/formatters';
import { isBackendReady } from '../lib/backendStatus';
import { useMotionMode } from '../motion/MotionProvider';
import { FeatureSoon } from './shared/FeatureSoon';
import './jobs/jobs.css';

const LazyJobsScene = React.lazy(() => import('../visuals/jobs/JobsScene'));
import { getLocalizedVacancyText } from '../lib/vacancyFilters';
import type { Application, VacancyWithCompany } from '../types/db';
import { useRouter } from '../utils/router';

export const JobDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const p = getPlatformDict(lang);
  const { isFull, isSafeMode, hasWebGL, isSoftwareGl } = useMotionMode();
  const [hydratedAfterPaint, setHydratedAfterPaint] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setHydratedAfterPaint(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const canMount3D = hydratedAfterPaint && isFull && !isSafeMode && hasWebGL && !isSoftwareGl;

  const configured = isBackendReady();
  const [vacancy, setVacancy] = useState<VacancyWithCompany | null>(null);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState('');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [existingApp, setExistingApp] = useState<Application | null>(null);

  const [applyOpen, setApplyOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const reportBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');

    Promise.all([fetchVacancyBySlug(slug), getCurrentUserWithProfile()])
      .then(async ([v, authSnap]) => {
        if (cancelled) return;
        setVacancy(v);
        setIsSignedIn(Boolean(authSnap?.user));
        if (v && authSnap?.user) {
          try {
            const myApp = await fetchMyApplicationForVacancy(v.id);
            if (!cancelled) setExistingApp(myApp);
          } catch {
            // ignore silently if RLS denies
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(translateDbError(err, lang));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [configured, slug, lang]);

  const loc = useMemo(() => (vacancy ? getLocalizedVacancyText(vacancy, lang) : null), [vacancy, lang]);

  // Dynamic meta & JobPosting JSON-LD (only real published non-demo vacancies when INDEXING_ENABLED)
  useEffect(() => {
    if (!vacancy || !loc) {
      setJobPostingJsonLd(null);
      return;
    }

    const descShort = (loc.summary || loc.description).slice(0, 155);
    setDynamicMeta(`${loc.title} — JobFinder`, descShort);

    if (INDEXING_ENABLED && !vacancy.is_demo && vacancy.status === 'published') {
      const baseSiteUrl = SITE_URL.trim().replace(/\/+$/, '');
      const empMap: Record<string, string> = {
        full: 'FULL_TIME',
        part: 'PART_TIME',
        project: 'CONTRACTOR',
        internship: 'INTERN',
      };
      const ld: Record<string, unknown> = {
        title: loc.title,
        description: loc.description,
        datePosted: vacancy.published_at || vacancy.created_at,
        employmentType: empMap[vacancy.employment_type] || 'OTHER',
        hiringOrganization: {
          '@type': 'Organization',
          name: vacancy.company?.name || 'JobFinder',
          ...(vacancy.company?.website ? { sameAs: vacancy.company.website } : {}),
          ...(vacancy.company?.logo_url ? { logo: vacancy.company.logo_url } : {}),
        },
        ...(vacancy.valid_through ? { validThrough: vacancy.valid_through } : {}),
        ...(baseSiteUrl ? { url: `${baseSiteUrl}/jobs/${encodeURIComponent(vacancy.slug)}` } : {}),
      };

      if (vacancy.work_format === 'remote') {
        ld.jobLocationType = 'TELECOMMUTE';
      } else if (vacancy.city) {
        ld.jobLocation = {
          '@type': 'Place',
          address: {
            '@type': 'PostalAddress',
            addressLocality: vacancy.city,
          },
        };
      }

      if (vacancy.salary_visible && (vacancy.salary_min || vacancy.salary_max)) {
        ld.baseSalary = {
          '@type': 'MonetaryAmount',
          currency: vacancy.salary_currency || 'UZS',
          value: {
            '@type': 'QuantitativeValue',
            ...(vacancy.salary_min ? { minValue: vacancy.salary_min } : {}),
            ...(vacancy.salary_max ? { maxValue: vacancy.salary_max } : {}),
            unitText: 'MONTH',
          },
        };
      }

      setJobPostingJsonLd(ld);
    } else {
      setJobPostingJsonLd(null);
    }

    return () => setJobPostingJsonLd(null);
  }, [vacancy, loc]);

  const handleApplyClick = () => {
    if (!isSignedIn) {
      navigate(`/login?next=${encodeURIComponent(`/jobs/${slug}`)}`);
      return;
    }
    setApplyOpen(true);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vacancy) return;
    setApplyError('');
    setApplying(true);
    try {
      const app = await submitApplication(vacancy.id, message);
      setExistingApp(app);
      setApplySuccess(true);
      setApplyOpen(false);
    } catch (err) {
      setApplyError(translateDbError(err, lang));
    } finally {
      setApplying(false);
    }
  };

  const salary = vacancy
    ? formatSalaryRange(
        vacancy.salary_min,
        vacancy.salary_max,
        vacancy.salary_currency,
        vacancy.salary_visible,
        lang
      )
    : null;

  return (
    <div className="relative min-h-screen pt-28 pb-20 px-4 sm:px-8">
      {canMount3D && (
        <React.Suspense fallback={null}>
          <LazyJobsScene variant="detail" />
        </React.Suspense>
      )}
      <div className="relative z-[1] mx-auto max-w-[920px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/jobs')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {p.jobs.backToJobs}
        </button>

        {!configured ? (
          <div className="mt-6 max-w-[720px]">
            <FeatureSoon variant="jobs" />
          </div>
        ) : loading ? (
          <div className="mt-6 space-y-4">
            <div className="jf-skeleton h-12 w-3/4 rounded-[12px]" />
            <div className="jf-skeleton h-6 w-1/3 rounded-[8px]" />
            <div className="jf-skeleton h-64 w-full rounded-[20px]" />
          </div>
        ) : error ? (
          <div role="alert" className="mt-6 p-6 rounded-[20px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10">
            <p className="text-sm font-semibold text-[var(--text-primary)]">{error}</p>
          </div>
        ) : !vacancy || !loc ? (
          <section className="jf-fade-up mt-6 p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center">
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
              {p.jobs.notFoundTitle}
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.jobs.notFoundDesc}</p>
          </section>
        ) : (
          <article className="jf-fade-up mt-6 space-y-6">
            {/* Header card */}
            <header className="p-6 sm:p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {vacancy.company?.logo_url ? (
                    <img
                      src={vacancy.company.logo_url}
                      alt={vacancy.company.name}
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-[12px] object-cover border border-[var(--border-subtle)] bg-white"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-12 h-12 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] flex items-center justify-center text-[#17BEFF]"
                    >
                      <Building2 className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                      <span>{vacancy.company?.name || '—'}</span>
                      {vacancy.company?.verified && (
                        <BadgeCheck
                          className="w-4 h-4 text-[#17BEFF]"
                          aria-label={p.jobs.companyVerified}
                        />
                      )}
                    </div>
                    {vacancy.company?.website && (
                      <a
                        href={vacancy.company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#17BEFF] hover:underline"
                      >
                        <span>{vacancy.company.website.replace(/^https?:\/\//, '')}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {vacancy.is_demo && (
                  <span className="px-3 py-1 rounded-full border border-[var(--border-strong)] text-xs font-bold text-[#17BEFF]">
                    {p.common.exampleBadge}
                  </span>
                )}
              </div>

              {loc.fallbackToRu && (
                <p className="mt-4 inline-block px-3 py-1.5 rounded-full border border-[#FFB020]/50 bg-[#FFB020]/10 text-xs font-semibold text-[#FFB020]">
                  {p.jobs.uzFallbackNotice}
                </p>
              )}

              <h1 className="mt-4 display-section text-[var(--text-primary)]">{loc.title}</h1>

              {salary && (
                <p className="mt-3 text-2xl font-extrabold text-[#17BEFF] tabular-nums">{salary}</p>
              )}

              <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <span className="px-3 py-1.5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                  {p.workFormats[vacancy.work_format]}
                </span>
                <span className="px-3 py-1.5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                  {p.employmentTypes[vacancy.employment_type]}
                </span>
                {vacancy.city && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    {vacancy.city}
                  </span>
                )}
                <span className="px-3 py-1.5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)] tabular-nums">
                  {p.jobs.minAge}: {vacancy.min_age}+
                </span>
                {vacancy.published_at && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)] tabular-nums">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {p.jobs.publishedAt}: {formatShortDate(vacancy.published_at, lang)}
                  </span>
                )}
                {vacancy.valid_through && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)] tabular-nums">
                    {p.jobs.validUntil}: {formatShortDate(vacancy.valid_through, lang)}
                  </span>
                )}
              </div>

              {Array.isArray(vacancy.tags) && vacancy.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {vacancy.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full text-xs font-semibold text-[var(--text-muted)] border border-[var(--border-subtle)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
                {existingApp ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      role="status"
                      aria-live="polite"
                      className="px-4 py-2.5 rounded-full bg-[#22D3A0]/15 border border-[#22D3A0]/50 text-sm font-bold text-[#22D3A0]"
                    >
                      {applySuccess ? p.jobs.applySuccess : p.jobs.alreadyApplied}
                    </span>
                    <a
                      href="/deals"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/deals');
                      }}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold"
                    >
                      {p.jobs.goToDeals}
                    </a>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyClick}
                    className="inline-flex items-center justify-center min-h-[44px] px-7 py-2.5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold transition-colors"
                  >
                    {p.jobs.applyTitle}
                  </button>
                )}

                <button
                  ref={reportBtnRef}
                  type="button"
                  onClick={() => {
                    if (!isSignedIn) {
                      navigate(`/login?next=${encodeURIComponent(`/jobs/${slug}`)}`);
                      return;
                    }
                    setReportOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full border border-[#FF5C7A]/50 text-sm font-bold text-[var(--text-primary)] hover:bg-[#FF5C7A]/12 transition-colors"
                >
                  <Flag className="w-4 h-4 text-[#FF5C7A]" aria-hidden="true" />
                  <span>{p.jobs.reportBtn}</span>
                </button>
              </div>
            </header>

            {/* Inline Apply Form */}
            {applyOpen && !existingApp && (
              <form
                onSubmit={handleSubmitApplication}
                className="p-6 sm:p-8 rounded-[24px] border border-[#17BEFF]/50 bg-[var(--bg-surface)] space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                    {p.jobs.applyTitle}
                  </h2>
                  <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                    {message.length} / 2000
                  </span>
                </div>
                <textarea
                  rows={5}
                  maxLength={2000}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                  placeholder={p.jobs.applyPlaceholder}
                  className="w-full px-4 py-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                {applyError && (
                  <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                    {applyError}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={applying || !message.trim()}
                    className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
                  >
                    {applying ? p.common.loading : p.jobs.applySubmit}
                  </button>
                  <button
                    type="button"
                    onClick={() => setApplyOpen(false)}
                    className="min-h-[44px] px-5 py-2.5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)]"
                  >
                    {p.common.cancel}
                  </button>
                </div>
              </form>
            )}

            {/* Description / Requirements / Conditions */}
            <section className="p-6 sm:p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                  {p.jobs.descriptionTitle}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                  {loc.description}
                </p>
              </div>

              {loc.requirements && (
                <div>
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                    {p.jobs.requirementsTitle}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                    {loc.requirements}
                  </p>
                </div>
              )}

              {loc.conditions && (
                <div>
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                    {p.jobs.conditionsTitle}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                    {loc.conditions}
                  </p>
                </div>
              )}
            </section>

            {/* Concrete protection measures */}
            <section className="p-6 sm:p-8 rounded-[24px] border border-[#22D3A0]/35 bg-[var(--bg-surface)]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#22D3A0] shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                  {p.jobs.protectionTitle}
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)] list-disc pl-5">
                {p.jobs.protectionPoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </section>
          </article>
        )}

        {vacancy && (
          <ReportModal
            open={reportOpen}
            targetType="vacancy"
            targetId={vacancy.id}
            triggerRef={reportBtnRef}
            onClose={() => setReportOpen(false)}
          />
        )}
      </div>
    </div>
  );
};

export default JobDetailPage;
