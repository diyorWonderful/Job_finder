import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  ChevronRight,
  Clock,
  ExternalLink,
  Flag,
  Heart,
  MapPin,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { fetchMyApplicationForVacancy, submitApplication } from '../api/applications';
import { getCurrentUserWithProfile } from '../api/auth';
import { fetchSimilarVacancies, fetchVacancyBySlug } from '../api/vacancies';
import { ReportModal } from '../components/ReportModal';
import { setDynamicMeta, setJobPostingJsonLd } from '../components/SeoHead';
import { INDEXING_ENABLED, SITE_URL, TEEN_STAGE_ENABLED } from '../config/site';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { isBackendReady } from '../lib/backendStatus';
import { translateDbError } from '../lib/dbErrors';
import { formatSalaryRange, formatShortDate } from '../lib/formatters';
import {
  getLocalizedVacancyText,
  isVacancyExpired,
  isVacancyExpiringSoon,
  isVacancyNew,
} from '../lib/vacancyFilters';
import { useMotionMode } from '../motion/MotionProvider';
import type { Application, VacancyWithCompany } from '../types/db';
import { useRouter } from '../utils/router';
import { SafeMarkdown } from './jobs/SafeMarkdown';
import { useSavedVacancies } from './jobs/savedVacancies';
import { FeatureSoon } from './shared/FeatureSoon';
import './jobs/jobs.css';

const LazyJobsScene = React.lazy(() => import('../visuals/jobs/JobsScene'));
const RETURN_STATE_KEY = 'jf_jobs_return_state';

function getCompanyMonogram(name?: string | null): string {
  const clean = (name || 'JF').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function getBackToJobsUrl(isDevPreview: boolean): string {
  try {
    const raw = window.sessionStorage.getItem(RETURN_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { search?: string };
      if (typeof parsed.search === 'string' && parsed.search.startsWith('?')) {
        return `/jobs${parsed.search}`;
      }
    }
  } catch {
    // ignore storage errors
  }
  return isDevPreview ? '/jobs?preview=1' : '/jobs';
}

export const JobDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { lang } = useI18n();
  const { navigate, search } = useRouter();
  const p = getPlatformDict(lang);
  const { isFull, isSafeMode, hasWebGL, isSoftwareGl } = useMotionMode();
  const { isSaved, toggleSaved } = useSavedVacancies();

  const [hydratedAfterPaint, setHydratedAfterPaint] = useState(false);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setHydratedAfterPaint(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const canMount3D = hydratedAfterPaint && isFull && !isSafeMode && hasWebGL && !isSoftwareGl;
  const configured = isBackendReady();
  const isDevPreview =
    Boolean(import.meta.env.DEV) &&
    new URLSearchParams(search).get('preview') === '1';

  const [vacancy, setVacancy] = useState<VacancyWithCompany | null>(null);
  const [similar, setSimilar] = useState<VacancyWithCompany[]>([]);
  const [loading, setLoading] = useState<boolean>(configured || isDevPreview);
  const [error, setError] = useState('');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [existingApp, setExistingApp] = useState<Application | null>(null);

  const [applyOpen, setApplyOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState(false);
  const [shareMsg, setShareMsg] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const reportBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;

    if (import.meta.env.DEV && isDevPreview) {
      setLoading(true);
      setError('');
      setSimilar([]);
      void import('./jobs/devPreviewFixtures').then((mod) => {
        if (cancelled) return;
        const found = mod.getDevPreviewVacancies().find((v) => v.slug === slug) ?? null;
        setVacancy(found);
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    if (!configured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    Promise.all([fetchVacancyBySlug(slug), getCurrentUserWithProfile()])
      .then(async ([v, authSnap]) => {
        if (cancelled) return;
        setVacancy(v);
        setIsSignedIn(Boolean(authSnap?.user));
        if (v) {
          const [myAppRes, simRes] = await Promise.all([
            authSnap?.user
              ? fetchMyApplicationForVacancy(v.id).catch(() => null)
              : Promise.resolve(null),
            fetchSimilarVacancies({
              excludeId: v.id,
              category: v.category,
              workFormat: v.work_format,
              limit: 3,
            }).catch(() => [] as VacancyWithCompany[]),
          ]);
          if (!cancelled) {
            setExistingApp(myAppRes);
            setSimilar(simRes);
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
  }, [configured, isDevPreview, slug, lang]);

  const loc = useMemo(() => (vacancy ? getLocalizedVacancyText(vacancy, lang) : null), [vacancy, lang]);

  const isArchived = Boolean(vacancy && (vacancy.status === 'archived' || vacancy.deleted_at));
  const isExpired = Boolean(vacancy && isVacancyExpired(vacancy.valid_through));
  const isAgeBlocked = Boolean(vacancy && !TEEN_STAGE_ENABLED && (vacancy.min_age ?? 18) < 18);
  const canShowContent = Boolean(vacancy && loc && !isArchived && !isExpired && !isAgeBlocked);

  // Dynamic meta & JobPosting JSON-LD strictly for real published non-demo vacancies when INDEXING_ENABLED
  useEffect(() => {
    if (!vacancy || !loc || !canShowContent) {
      setJobPostingJsonLd(null);
      return;
    }

    const descShort = (loc.summary || loc.description).slice(0, 155);
    setDynamicMeta(`${loc.title} — JobFinder`, descShort);

    if (INDEXING_ENABLED && !vacancy.is_demo && vacancy.status === 'published' && !isExpired) {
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
  }, [vacancy, loc, canShowContent, isExpired]);

  const handleApplyClick = () => {
    if (isDevPreview) return;
    if (!isSignedIn) {
      navigate(`/login?next=${encodeURIComponent(`/jobs/${slug}`)}`);
      return;
    }
    setApplyOpen(true);
  };

  const handleReportClick = () => {
    if (isDevPreview) return;
    if (!isSignedIn) {
      navigate(`/login?next=${encodeURIComponent(`/jobs/${slug}`)}`);
      return;
    }
    setReportOpen(true);
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareMsg(p.jobsShowcase.linkCopied);
      window.setTimeout(() => setShareMsg(''), 2500);
    } catch {
      setShareMsg('');
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vacancy) return;
    setApplying(true);
    setApplyError('');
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
  const isNew = vacancy ? isVacancyNew(vacancy.published_at) : false;
  const isExpiring = vacancy ? isVacancyExpiringSoon(vacancy.valid_through) : false;
  const saved = vacancy ? isSaved(vacancy.id) : false;
  const backUrl = getBackToJobsUrl(Boolean(import.meta.env.DEV && isDevPreview));

  return (
    <div className="relative min-h-screen pt-28 pb-28 sm:pb-20 px-4 sm:px-8">
      <div aria-hidden="true" className="jf-jobs-light-veil" />
      {canMount3D && (
        <React.Suspense fallback={null}>
          <LazyJobsScene variant="detail" />
        </React.Suspense>
      )}
      <div className="relative z-[1] mx-auto max-w-[920px] jf-stagger">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)]"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="min-h-[44px] inline-flex items-center hover:underline jf-jobs-accent-link"
          >
            {p.jobsShowcase.breadcrumbHome}
          </a>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <a
            href={backUrl}
            onClick={(e) => {
              e.preventDefault();
              navigate(backUrl);
            }}
            className="min-h-[44px] inline-flex items-center jf-jobs-accent-link hover:underline"
          >
            {p.jobs.title}
          </a>
          {canShowContent && loc && (
            <>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[44ch] text-[var(--text-secondary)]">
                {loc.title}
              </span>
            </>
          )}
        </nav>

        {shareMsg && (
          <p
            role="status"
            aria-live="polite"
            className="mt-2 inline-block px-3.5 py-1.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/45 text-xs font-bold text-[#10B981]"
          >
            {shareMsg}
          </p>
        )}

        {!configured && !isDevPreview ? (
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
          <div role="alert" className="mt-6 p-6 rounded-[20px] jf-jobs-glass border border-[#FF5C7A]/55">
            <p className="text-sm font-semibold text-[var(--text-primary)]">{error}</p>
          </div>
        ) : !vacancy || !loc || isArchived || isExpired || isAgeBlocked ? (
          <section className="jf-fade-up mt-6 p-8 rounded-[24px] jf-jobs-glass text-center space-y-3">
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
              {isArchived
                ? p.jobsShowcase.archivedTitle
                : isExpired
                  ? p.jobsShowcase.expiredTitle
                  : isAgeBlocked
                    ? p.jobsShowcase.ageRestrictedTitle
                    : p.jobs.notFoundTitle}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-[52ch] mx-auto">
              {isArchived
                ? p.jobsShowcase.archivedDesc
                : isExpired
                  ? p.jobsShowcase.expiredDesc
                  : isAgeBlocked
                    ? p.jobsShowcase.ageRestrictedDesc
                    : p.jobs.notFoundDesc}
            </p>
            <button
              type="button"
              onClick={() => navigate(backUrl)}
              className="mt-2 min-h-[44px] px-6 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
            >
              {p.jobs.backToJobs}
            </button>
          </section>
        ) : (
          <article className="jf-fade-up mt-4 space-y-6">
            {/* Glass Header Card */}
            <header className="p-6 sm:p-8 rounded-[24px] jf-jobs-glass">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {vacancy.company?.logo_url ? (
                    <img
                      src={vacancy.company.logo_url}
                      alt={vacancy.company.name}
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-[12px] object-cover border border-[var(--border-subtle)] bg-white shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-12 h-12 rounded-[12px] jf-jobs-monogram flex items-center justify-center text-sm font-extrabold shrink-0"
                    >
                      {getCompanyMonogram(vacancy.company?.name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                      <span className="truncate">{vacancy.company?.name || '—'}</span>
                      {vacancy.company?.verified && (
                        <BadgeCheck
                          className="w-4 h-4 text-[#17BEFF] shrink-0"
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={saved}
                    aria-label={saved ? p.jobsShowcase.unsaveVacancy : p.jobsShowcase.saveVacancy}
                    onClick={() => toggleSaved(vacancy.id)}
                    className={`w-11 h-11 rounded-full border inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF] ${
                      saved
                        ? 'border-[#FF5C7A]/60 bg-[#FF5C7A]/12 text-[#FF5C7A]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[#17BEFF]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShare()}
                    aria-label={p.jobsShowcase.shareBtn}
                    className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] hover:border-[#17BEFF] inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
                  >
                    <Share2 className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
                    <span className="hidden sm:inline">{p.jobsShowcase.shareBtn}</span>
                  </button>
                </div>
              </div>

              {(vacancy.is_demo || isNew || isExpiring) && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {vacancy.is_demo && (
                    <span className="px-3 py-1 rounded-full border border-[#17BEFF]/55 bg-[#17BEFF]/12 text-xs font-bold text-[#17BEFF]">
                      {p.common.exampleBadge}
                    </span>
                  )}
                  {isNew && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/45 text-xs font-bold text-[#10B981]">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {p.jobsShowcase.badgeNew}
                    </span>
                  )}
                  {isExpiring && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/45 text-xs font-bold text-[#F59E0B]">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {p.jobsShowcase.badgeExpiringSoon}
                    </span>
                  )}
                </div>
              )}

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
                <span className="px-3 py-1.5 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
                  {p.workFormats[vacancy.work_format]}
                </span>
                <span className="px-3 py-1.5 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
                  {p.employmentTypes[vacancy.employment_type]}
                </span>
                {vacancy.city && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    {vacancy.city}
                  </span>
                )}
                <span className="px-3 py-1.5 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)] tabular-nums">
                  {p.jobs.minAge}: {vacancy.min_age}+
                </span>
                {vacancy.published_at && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)] tabular-nums">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {p.jobs.publishedAt}: {formatShortDate(vacancy.published_at, lang)}
                  </span>
                )}
                {vacancy.valid_through && (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)] tabular-nums">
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

              {/* Desktop actions */}
              <div className="hidden sm:flex mt-6 pt-5 border-t border-[var(--border-subtle)] flex-wrap items-center gap-3">
                {existingApp ? (
                  <>
                    <span
                      role="status"
                      aria-live="polite"
                      className="px-4 py-2.5 rounded-full bg-[#22D3A0]/15 border border-[#22D3A0]/50 text-sm font-bold text-[#22D3A0]"
                    >
                      {applySuccess ? p.jobs.applySuccess : p.jobs.alreadyApplied}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/deals')}
                      className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold"
                    >
                      {p.jobs.goToDeals}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isDevPreview}
                    onClick={handleApplyClick}
                    className="min-h-[44px] px-7 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-55 transition-colors"
                  >
                    {p.jobs.applyTitle}
                  </button>
                )}

                <button
                  ref={reportBtnRef}
                  type="button"
                  disabled={isDevPreview}
                  onClick={handleReportClick}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full border border-[#FF5C7A]/50 text-sm font-bold text-[var(--text-primary)] hover:bg-[#FF5C7A]/12 disabled:opacity-55 transition-colors"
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
                className="p-6 sm:p-8 rounded-[24px] jf-jobs-glass border border-[#17BEFF]/55 space-y-4"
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
                  className="w-full px-4 py-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-page)]/90 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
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
                    className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
                  >
                    {applying ? p.common.loading : p.jobs.applySubmit}
                  </button>
                  <button
                    type="button"
                    onClick={() => setApplyOpen(false)}
                    className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)]"
                  >
                    {p.common.cancel}
                  </button>
                </div>
              </form>
            )}

            {/* Safe Markdown content */}
            <section className="p-6 sm:p-8 rounded-[24px] jf-jobs-glass space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--text-primary)] mb-2">
                  {p.jobs.descriptionTitle}
                </h2>
                <SafeMarkdown content={loc.description} />
              </div>

              {loc.requirements && (
                <div>
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)] mb-2">
                    {p.jobs.requirementsTitle}
                  </h2>
                  <SafeMarkdown content={loc.requirements} />
                </div>
              )}

              {loc.conditions && (
                <div>
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)] mb-2">
                    {p.jobs.conditionsTitle}
                  </h2>
                  <SafeMarkdown content={loc.conditions} />
                </div>
              )}
            </section>

            {/* Concrete protection measures */}
            <section className="p-6 sm:p-8 rounded-[24px] jf-jobs-glass border border-[#22D3A0]/35">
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

            {/* Similar real vacancies (hidden when empty) */}
            {similar.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
                  {p.jobsShowcase.similarTitle}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {similar.map((item) => {
                    const itemLoc = getLocalizedVacancyText(item, lang);
                    const url = `/jobs/${encodeURIComponent(item.slug)}`;
                    return (
                      <a
                        key={item.id}
                        href={url}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(url);
                        }}
                        className="jf-jobs-glass jf-jobs-card-hover rounded-[18px] p-5 flex flex-col justify-between gap-2"
                      >
                        <p className="text-xs font-semibold text-[var(--text-muted)] truncate">
                          {item.company?.name || '—'}
                        </p>
                        <h3 className="text-sm font-extrabold text-[var(--text-primary)] leading-snug">
                          {itemLoc.title}
                        </h3>
                        <span className="text-xs font-bold text-[#17BEFF]">
                          {p.workFormats[item.work_format]}
                        </span>
                      </a>
                    );
                  })}
                </div>
              </section>
            )}
          </article>
        )}

        {vacancy && !isDevPreview && (
          <ReportModal
            open={reportOpen}
            targetType="vacancy"
            targetId={vacancy.id}
            triggerRef={reportBtnRef}
            onClose={() => setReportOpen(false)}
          />
        )}
      </div>

      {/* Sticky mobile action bar */}
      {canShowContent && (
        <div
          aria-label={p.jobs.applyTitle}
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 jf-jobs-glass border-t border-[var(--border-subtle)] px-4 py-2.5 flex items-center gap-2"
        >
          <button
            type="button"
            disabled={isDevPreview || Boolean(existingApp)}
            onClick={handleApplyClick}
            className="flex-1 min-h-[44px] px-4 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold disabled:opacity-55"
          >
            {existingApp ? p.jobs.alreadyApplied : p.jobs.applyTitle}
          </button>
          <button
            type="button"
            disabled={isDevPreview}
            onClick={handleReportClick}
            aria-label={p.jobs.reportBtn}
            className="w-11 h-11 rounded-full border border-[#FF5C7A]/50 inline-flex items-center justify-center text-[#FF5C7A] shrink-0 disabled:opacity-55"
          >
            <Flag className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label={p.jobsShowcase.shareBtn}
            className="w-11 h-11 rounded-full border border-[var(--border-subtle)] inline-flex items-center justify-center text-[#17BEFF] shrink-0"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default JobDetailPage;
