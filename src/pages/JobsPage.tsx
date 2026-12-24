import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, Calendar, MapPin, Search, X } from 'lucide-react';
import { getCurrentUserWithProfile } from '../api/auth';
import { fetchPublicVacancies } from '../api/vacancies';
import { TEEN_STAGE_ENABLED } from '../config/site';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { isBackendReady } from '../lib/backendStatus';
import { formatSalaryRange, formatShortDate } from '../lib/formatters';
import { useMotionMode } from '../motion/MotionProvider';
import { setHoveredJobIndex } from '../visuals/jobs/jobsHoverBridge';
import {
  EMPTY_VACANCY_FILTERS,
  filterAndSortVacancies,
  getLocalizedVacancyText,
  type VacancyFilterState,
} from '../lib/vacancyFilters';
import type { EmploymentType, VacancyWithCompany, WorkFormat } from '../types/db';
import { useRouter } from '../utils/router';
import { JobsEmptyShowcase } from './jobs/JobsEmptyShowcase';
import { JobsGhostCards } from './jobs/JobsGhostCards';
import { JobsSidebar } from './jobs/JobsSidebar';
import './jobs/jobs.css';

const LazyJobsScene = React.lazy(() => import('../visuals/jobs/JobsScene'));
const PAGE_SIZE = 12;

function getCompanyMonogram(name?: string | null): string {
  const clean = (name || 'JF').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export const JobsPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate, search } = useRouter();
  const p = getPlatformDict(lang);
  const { isFull, isSafeMode, hasWebGL, isSoftwareGl } = useMotionMode();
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

  const [rawItems, setRawItems] = useState<VacancyWithCompany[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(configured || isDevPreview);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [filters, setFilters] = useState<VacancyFilterState>(EMPTY_VACANCY_FILTERS);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      if (import.meta.env.DEV && isDevPreview) {
        setLoading(true);
        setError('');
        const mod = await import('./jobs/devPreviewFixtures');
        setRawItems(mod.getDevPreviewVacancies());
        setTotal(null);
        setLoading(false);
        return;
      }

      if (!configured) {
        setLoading(false);
        return;
      }

      if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');

      try {
        const res = await fetchPublicVacancies({ limit: PAGE_SIZE, offset });
        setTotal(res.total);
        setRawItems((prev) => {
          if (!append) return res.items;
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...res.items.filter((x) => !seen.has(x.id))];
        });
      } catch {
        setError(p.jobsShowcase.networkError);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [configured, isDevPreview, p.jobsShowcase.networkError]
  );

  useEffect(() => {
    void loadPage(0, false);
    if (configured && !isDevPreview) {
      void getCurrentUserWithProfile()
        .then((snap) => setIsSignedIn(Boolean(snap?.user)))
        .catch(() => setIsSignedIn(false));
    }
  }, [configured, isDevPreview, loadPage]);

  // '/' keyboard shortcut focuses the search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const cities = useMemo(() => {
    const set = new Set<string>();
    rawItems.forEach((v) => {
      if (v.city?.trim()) set.add(v.city.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rawItems]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    rawItems.forEach((v) => {
      if (v.category?.trim()) set.add(v.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rawItems]);

  const visibleItems = useMemo(
    () => filterAndSortVacancies(rawItems, filters, lang, TEEN_STAGE_ENABLED),
    [rawItems, filters, lang]
  );

  const hasActiveFilters =
    Boolean(filters.query.trim()) ||
    filters.workFormat !== 'all' ||
    filters.employmentType !== 'all' ||
    filters.city !== 'all' ||
    filters.category !== 'all' ||
    Boolean(filters.tag);

  const canLoadMore =
    !isDevPreview &&
    (total !== null ? rawItems.length < total : rawItems.length >= PAGE_SIZE);

  const showEmptyShowcase =
    !loading &&
    !error &&
    rawItems.length === 0 &&
    !hasActiveFilters;

  const realCountToShow =
    !isDevPreview && total !== null && total > 0 ? total : null;

  return (
    <div className="relative min-h-screen pt-28 pb-20 px-4 sm:px-8">
      {canMount3D && (
        <React.Suspense fallback={null}>
          <LazyJobsScene variant="catalog" />
        </React.Suspense>
      )}
      <div className="relative z-[1] mx-auto max-w-[1240px] jf-stagger">
        {/* Header block */}
        <header className="jf-fade-up flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
            >
              {p.common.backHome}
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="display-section text-[var(--text-primary)]">
                {p.jobs.title}
              </h1>
              {realCountToShow !== null && (
                <span className="px-3 py-1 rounded-full jf-jobs-glass text-xs font-extrabold text-[#17BEFF] tabular-nums">
                  {p.jobsShowcase.countLabel(realCountToShow)}
                </span>
              )}
            </div>

            <p className="text-base text-[var(--text-secondary)] max-w-[60ch]">
              {p.jobsShowcase.subtitle}
            </p>
            {!TEEN_STAGE_ENABLED && (
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                {p.jobs.teenNotice}
              </p>
            )}
          </div>

          {configured && !isDevPreview && (
            <div className="flex flex-wrap items-center gap-2">
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={() => navigate('/deals')}
                  className="min-h-[44px] px-5 rounded-full jf-jobs-glass hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)] transition-colors"
                >
                  {p.common.dealsLink}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login?next=/jobs')}
                  className="min-h-[44px] px-5 rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-sm font-bold transition-colors"
                >
                  {p.common.loginLink}
                </button>
              )}
            </div>
          )}
        </header>

        {/* DEV preview banner */}
        {import.meta.env.DEV && isDevPreview && (
          <div
            role="status"
            className="mt-5 p-3.5 rounded-[14px] border border-[#17BEFF]/55 bg-[#17BEFF]/12 text-xs sm:text-sm font-bold text-[var(--text-primary)]"
          >
            {p.jobsShowcase.devPreviewBanner}
          </div>
        )}

        {/* Glass search bar + filter row */}
        <section
          aria-label={p.jobs.title}
          className="jf-fade-up mt-7 p-4 sm:p-5 rounded-[22px] jf-jobs-glass space-y-3.5"
        >
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={filters.query}
              onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
              placeholder={p.jobs.searchPlaceholder}
              aria-label={p.jobs.searchPlaceholder}
              className="w-full min-h-[46px] pl-11 pr-12 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)]/85 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:border-[#17BEFF] focus-visible:shadow-[0_0_0_3px_rgba(23,190,255,0.28)]"
            />
            <kbd
              aria-hidden="true"
              className="hidden sm:inline-flex items-center justify-center absolute right-3.5 top-1/2 -translate-y-1/2 min-w-[24px] h-6 px-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-mono font-bold text-[var(--text-muted)] pointer-events-none"
            >
              {p.jobsShowcase.searchShortcutHint}
            </kbd>
          </div>

          <div className="jf-jobs-chips-scroll flex sm:flex-wrap items-center gap-2.5 pb-1">
            <label className="shrink-0">
              <span className="sr-only">{p.jobs.formatLabel}</span>
              <select
                value={filters.workFormat}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, workFormat: e.target.value as WorkFormat | 'all' }))
                }
                aria-label={p.jobs.formatLabel}
                className="min-h-[44px] px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)]/85 text-xs sm:text-sm font-semibold text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
              >
                <option value="all">{p.jobs.formatLabel}: {p.common.all}</option>
                <option value="remote">{p.workFormats.remote}</option>
                <option value="office">{p.workFormats.office}</option>
                <option value="hybrid">{p.workFormats.hybrid}</option>
              </select>
            </label>

            <label className="shrink-0">
              <span className="sr-only">{p.jobs.typeLabel}</span>
              <select
                value={filters.employmentType}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    employmentType: e.target.value as EmploymentType | 'all',
                  }))
                }
                aria-label={p.jobs.typeLabel}
                className="min-h-[44px] px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)]/85 text-xs sm:text-sm font-semibold text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
              >
                <option value="all">{p.jobs.typeLabel}: {p.common.all}</option>
                <option value="full">{p.employmentTypes.full}</option>
                <option value="part">{p.employmentTypes.part}</option>
                <option value="project">{p.employmentTypes.project}</option>
                <option value="internship">{p.employmentTypes.internship}</option>
              </select>
            </label>

            <label className="shrink-0">
              <span className="sr-only">{p.jobs.cityLabel}</span>
              <select
                value={filters.city}
                onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
                aria-label={p.jobs.cityLabel}
                className="min-h-[44px] px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)]/85 text-xs sm:text-sm font-semibold text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
              >
                <option value="all">{p.jobs.cityLabel}: {p.common.all}</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="shrink-0">
              <span className="sr-only">{p.jobs.categoryLabel}</span>
              <select
                value={filters.category}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                aria-label={p.jobs.categoryLabel}
                className="min-h-[44px] px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)]/85 text-xs sm:text-sm font-semibold text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
              >
                <option value="all">{p.jobs.categoryLabel}: {p.common.all}</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            {filters.tag && (
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, tag: '' }))}
                className="shrink-0 inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full bg-[#17BEFF]/20 border border-[#17BEFF]/50 text-xs font-bold text-[var(--text-primary)]"
              >
                <span>#{filters.tag}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => setFilters(EMPTY_VACANCY_FILTERS)}
                className="shrink-0 min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#17BEFF]"
              >
                {p.common.resetFilters}
              </button>
            )}
          </div>
        </section>

        {/* Live status announcer */}
        <div role="status" aria-live="polite" className="sr-only">
          {loading
            ? p.common.loading
            : error
              ? error
              : showEmptyShowcase
                ? p.jobsShowcase.emptyShowcaseTitle
                : p.jobsShowcase.countLabel(visibleItems.length)}
        </div>

        {/* Main 2-column showcase: cards + sticky sidebar */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-6">
            {error && (
              <div
                role="alert"
                className="p-5 rounded-[20px] jf-jobs-glass border border-[#FF5C7A]/55 flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-sm font-semibold text-[var(--text-primary)]">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadPage(0, false)}
                  className="min-h-[44px] px-5 rounded-full border border-[#FF5C7A]/65 text-xs font-bold text-[var(--text-primary)] hover:bg-[#FF5C7A]/15"
                >
                  {p.common.retry}
                </button>
              </div>
            )}

            {loading ? (
              <JobsGhostCards count={6} />
            ) : showEmptyShowcase ? (
              <JobsEmptyShowcase />
            ) : visibleItems.length === 0 ? (
              <div className="p-10 rounded-[24px] jf-jobs-glass text-center space-y-4">
                <p className="text-base font-bold text-[var(--text-primary)]">
                  {hasActiveFilters ? p.jobs.emptyFiltered : p.jobs.emptyTitle}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY_VACANCY_FILTERS)}
                    className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)]"
                  >
                    {p.common.resetFilters}
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {visibleItems.map((v, idx) => {
                    const loc = getLocalizedVacancyText(v, lang);
                    const salary = formatSalaryRange(
                      v.salary_min,
                      v.salary_max,
                      v.salary_currency,
                      v.salary_visible,
                      lang
                    );
                    const detailUrl = `/jobs/${encodeURIComponent(v.slug)}`;

                    return (
                      <article
                        key={v.id}
                        onPointerEnter={() => setHoveredJobIndex(idx)}
                        onPointerLeave={() => setHoveredJobIndex(null)}
                        className="h-full flex flex-col justify-between p-5 sm:p-6 rounded-[20px] jf-jobs-glass jf-jobs-card-hover"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {v.company?.logo_url ? (
                                <img
                                  src={v.company.logo_url}
                                  alt={v.company.name}
                                  width={40}
                                  height={40}
                                  loading="lazy"
                                  className="w-10 h-10 rounded-[10px] object-cover border border-[var(--border-subtle)] bg-white shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div
                                  aria-hidden="true"
                                  className="w-10 h-10 rounded-[10px] jf-jobs-monogram flex items-center justify-center text-xs font-extrabold shrink-0"
                                >
                                  {getCompanyMonogram(v.company?.name)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[var(--text-secondary)] truncate flex items-center gap-1">
                                  <span className="truncate">{v.company?.name || '—'}</span>
                                  {v.company?.verified && (
                                    <BadgeCheck
                                      className="w-3.5 h-3.5 text-[#17BEFF] shrink-0"
                                      aria-label={p.jobs.companyVerified}
                                    />
                                  )}
                                </p>
                              </div>
                            </div>

                            {v.is_demo && (
                              <span className="px-2.5 py-1 rounded-full border border-[#17BEFF]/55 bg-[#17BEFF]/12 text-[11px] font-bold text-[#17BEFF] shrink-0">
                                {p.common.exampleBadge}
                              </span>
                            )}
                          </div>

                          <h2 className="mt-4 text-lg font-extrabold text-[var(--text-primary)] leading-snug">
                            <a
                              href={detailUrl}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(detailUrl);
                              }}
                              className="hover:text-[#17BEFF] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF] rounded"
                            >
                              {loc.title}
                            </a>
                          </h2>

                          <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                            <span className="px-2.5 py-1 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
                              {p.workFormats[v.work_format]}
                            </span>
                            <span className="px-2.5 py-1 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
                              {p.employmentTypes[v.employment_type]}
                            </span>
                            {v.city && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
                                <MapPin className="w-3 h-3" aria-hidden="true" />
                                {v.city}
                              </span>
                            )}
                          </div>

                          {salary && (
                            <p className="mt-3 text-base font-extrabold text-[#17BEFF] tabular-nums">
                              {salary}
                            </p>
                          )}

                          {Array.isArray(v.tags) && v.tags.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {v.tags.slice(0, 3).map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => setFilters((f) => ({ ...f, tag }))}
                                  className="min-h-[32px] px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-[var(--text-muted)] hover:text-[#17BEFF] border border-[var(--border-subtle)]"
                                >
                                  #{tag}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                          {v.valid_through ? (
                            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] tabular-nums">
                              <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              {formatShortDate(v.valid_through, lang)}
                            </span>
                          ) : (
                            <span />
                          )}
                          <a
                            href={detailUrl}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(detailUrl);
                            }}
                            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-full bg-[#0A63FF]/18 hover:bg-[#0A63FF] border border-[#0A63FF]/45 text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:text-white transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
                          >
                            {p.jobs.detailsBtn}
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {canLoadMore && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => void loadPage(rawItems.length, true)}
                      className="min-h-[44px] px-7 py-2.5 rounded-full jf-jobs-glass hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)] disabled:opacity-50"
                    >
                      {loadingMore ? p.common.loading : p.jobs.loadMore}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Sticky sidebar on desktop, below list on mobile */}
          <div className="lg:col-span-4 xl:col-span-3">
            <JobsSidebar />
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobsPage;
