import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGroup } from 'motion/react';
import { Heart, Search, X } from 'lucide-react';
import { getCurrentUserWithProfile } from '../api/auth';
import { fetchPublicVacancies } from '../api/vacancies';
import { TEEN_STAGE_ENABLED } from '../config/site';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { isBackendReady } from '../lib/backendStatus';
import {
  EMPTY_VACANCY_FILTERS,
  filterAndSortVacancies,
  parseVacancyFiltersFromSearch,
  serializeVacancyFiltersToSearch,
  type VacancyFilterState,
  type VacancySortMode,
} from '../lib/vacancyFilters';
import { useMotionMode } from '../motion/MotionProvider';
import type { EmploymentType, VacancyWithCompany, WorkFormat } from '../types/db';
import { useRouter } from '../utils/router';
import { CountUpNumber } from './jobs/CountUpNumber';
import { JobCard } from './jobs/JobCard';
import { JobsEmptyShowcase } from './jobs/JobsEmptyShowcase';
import { JobsGhostCards } from './jobs/JobsGhostCards';
import { JobsSidebar } from './jobs/JobsSidebar';
import { useSavedVacancies } from './jobs/savedVacancies';
import './jobs/jobs.css';

const LazyJobsScene = React.lazy(() => import('../visuals/jobs/JobsScene'));
const PAGE_SIZE = 12;
const PREVIEW_PAGE_SIZE = 9;
const RETURN_STATE_KEY = 'jf_jobs_return_state';

export const JobsPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate, search } = useRouter();
  const p = getPlatformDict(lang);
  const { isFull, isSafeMode, hasWebGL, isSoftwareGl } = useMotionMode();
  const { savedIds, savedCount, isSaved, toggleSaved } = useSavedVacancies();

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
  const [previewLimit, setPreviewLimit] = useState<number>(PREVIEW_PAGE_SIZE);
  const [loading, setLoading] = useState<boolean>(configured || isDevPreview);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [filters, setFilters] = useState<VacancyFilterState>(() =>
    parseVacancyFiltersFromSearch(search)
  );
  const searchInputRef = useRef<HTMLInputElement>(null);
  const restoredScrollRef = useRef(false);

  // Sync filters -> URL query string without page reload (preserving preview/debug3d/safe/motion)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextSearch = serializeVacancyFiltersToSearch(filters, window.location.search);
    if (nextSearch !== window.location.search) {
      window.history.replaceState({}, '', `${window.location.pathname}${nextSearch}`);
    }
  }, [filters]);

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

  // Restore saved scroll position when returning from /jobs/:slug
  useEffect(() => {
    if (loading || restoredScrollRef.current) return;
    restoredScrollRef.current = true;
    try {
      const raw = window.sessionStorage.getItem(RETURN_STATE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { scrollY?: number };
      window.sessionStorage.removeItem(RETURN_STATE_KEY);
      if (typeof saved.scrollY === 'number' && saved.scrollY > 0) {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: saved.scrollY, behavior: 'auto' });
        });
      }
    } catch {
      // ignore storage errors
    }
  }, [loading]);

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

  const filteredItems = useMemo(
    () => filterAndSortVacancies(rawItems, filters, lang, TEEN_STAGE_ENABLED, Date.now(), savedIds),
    [rawItems, filters, lang, savedIds]
  );

  const visibleItems = useMemo(
    () => (isDevPreview ? filteredItems.slice(0, previewLimit) : filteredItems),
    [filteredItems, isDevPreview, previewLimit]
  );

  const hasActiveFilters =
    Boolean(filters.query.trim()) ||
    filters.workFormat !== 'all' ||
    filters.employmentType !== 'all' ||
    filters.city !== 'all' ||
    filters.category !== 'all' ||
    Boolean(filters.tag) ||
    Boolean(filters.savedOnly) ||
    (filters.sort ?? 'newest') !== 'newest';

  const canLoadMore = isDevPreview
    ? filteredItems.length > previewLimit
    : total !== null
      ? rawItems.length < total
      : rawItems.length >= PAGE_SIZE;

  const showEmptyShowcase = !loading && !error && rawItems.length === 0 && !hasActiveFilters;
  const realCountToShow = !isDevPreview && total !== null && total > 0 ? total : null;

  const handleOpenDetail = (url: string) => {
    try {
      window.sessionStorage.setItem(
        RETURN_STATE_KEY,
        JSON.stringify({
          search: window.location.search,
          scrollY: window.scrollY,
        })
      );
    } catch {
      // ignore storage errors
    }
    navigate(url);
  };

  return (
    <div className="relative min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div aria-hidden="true" className="jf-jobs-light-veil" />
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
              className="min-h-[44px] inline-flex items-center text-sm font-bold jf-jobs-accent-link hover:underline rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
            >
              {p.common.backHome}
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="display-section text-[var(--text-primary)]">{p.jobs.title}</h1>
              {realCountToShow !== null && (
                <span className="px-3 py-1 rounded-full jf-jobs-glass text-xs font-extrabold text-[#17BEFF] tabular-nums">
                  <CountUpNumber value={realCountToShow} />
                </span>
              )}
            </div>

            <p className="text-base text-[var(--text-secondary)] max-w-[60ch]">
              {p.jobsShowcase.subtitle}
            </p>
            {!TEEN_STAGE_ENABLED && (
              <p className="text-xs font-semibold text-[var(--text-muted)]">{p.jobs.teenNotice}</p>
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

        {/* Glass search bar + filter & sort row */}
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

            <label className="shrink-0">
              <span className="sr-only">{p.jobsShowcase.sortLabel}</span>
              <select
                value={filters.sort ?? 'newest'}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, sort: e.target.value as VacancySortMode }))
                }
                aria-label={p.jobsShowcase.sortLabel}
                className="min-h-[44px] px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)]/85 text-xs sm:text-sm font-semibold text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
              >
                <option value="newest">{p.jobsShowcase.sortLabel}: {p.jobsShowcase.sortNewest}</option>
                <option value="expiring">{p.jobsShowcase.sortLabel}: {p.jobsShowcase.sortExpiring}</option>
              </select>
            </label>

            <button
              type="button"
              aria-pressed={Boolean(filters.savedOnly)}
              onClick={() => setFilters((f) => ({ ...f, savedOnly: !f.savedOnly }))}
              className={`shrink-0 inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full border text-xs sm:text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF] ${
                filters.savedOnly
                  ? 'bg-[#FF5C7A]/18 border-[#FF5C7A]/60 text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-page)]/85 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${filters.savedOnly ? 'text-[#FF5C7A] fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{p.jobsShowcase.savedOnly}</span>
              {savedCount > 0 && <span className="tabular-nums">({savedCount})</span>}
            </button>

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

        {/* Live results announcer */}
        <div role="status" aria-live="polite" className="sr-only">
          {loading
            ? p.common.loading
            : error
              ? error
              : showEmptyShowcase
                ? p.jobsShowcase.emptyShowcaseTitle
                : p.jobsShowcase.countLabel(filteredItems.length)}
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
                  {filters.savedOnly
                    ? p.jobsShowcase.emptySaved
                    : hasActiveFilters
                      ? p.jobs.emptyFiltered
                      : p.jobs.emptyTitle}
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
                <LayoutGroup id="jobs-grid">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {visibleItems.map((v, idx) => {
                      const detailUrl = `/jobs/${encodeURIComponent(v.slug)}${
                        import.meta.env.DEV && isDevPreview ? '?preview=1' : ''
                      }`;
                      return (
                        <JobCard
                          key={v.id}
                          vacancy={v}
                          index={idx}
                          lang={lang}
                          dict={p}
                          detailUrl={detailUrl}
                          isSaved={isSaved(v.id)}
                          onToggleSave={toggleSaved}
                          onTagClick={(tag) => setFilters((f) => ({ ...f, tag }))}
                          onOpenDetail={handleOpenDetail}
                        />
                      );
                    })}
                  </div>
                </LayoutGroup>

                {canLoadMore && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => {
                        if (isDevPreview) {
                          setPreviewLimit((n) => n + PREVIEW_PAGE_SIZE);
                        } else {
                          void loadPage(rawItems.length, true);
                        }
                      }}
                      className="min-h-[44px] px-7 py-2.5 rounded-full jf-jobs-glass hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
                    >
                      {loadingMore ? p.common.loading : p.jobs.loadMore}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="lg:col-span-4 xl:col-span-3">
            <JobsSidebar />
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobsPage;
