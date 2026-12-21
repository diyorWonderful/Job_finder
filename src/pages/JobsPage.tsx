import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Building2, Calendar, MapPin, Search, X } from 'lucide-react';
import { getCurrentUserWithProfile } from '../api/auth';
import { fetchPublicVacancies } from '../api/vacancies';
import { TEEN_STAGE_ENABLED } from '../config/site';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { translateDbError } from '../lib/dbErrors';
import { formatSalaryRange, formatShortDate } from '../lib/formatters';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  EMPTY_VACANCY_FILTERS,
  filterAndSortVacancies,
  getLocalizedVacancyText,
  type VacancyFilterState,
} from '../lib/vacancyFilters';
import type { EmploymentType, VacancyWithCompany, WorkFormat } from '../types/db';
import { useRouter } from '../utils/router';

const PAGE_SIZE = 12;

export const JobsPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const p = getPlatformDict(lang);

  const configured = isSupabaseConfigured();
  const [rawItems, setRawItems] = useState<VacancyWithCompany[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [filters, setFilters] = useState<VacancyFilterState>(EMPTY_VACANCY_FILTERS);

  const loadPage = useCallback(
    async (offset: number, append: boolean) => {
      if (!configured) return;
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
      } catch (err) {
        setError(translateDbError(err, lang));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [configured, lang]
  );

  useEffect(() => {
    if (!configured) return;
    void loadPage(0, false);
    void getCurrentUserWithProfile().then((snap) => setIsSignedIn(Boolean(snap?.user)));
  }, [configured, loadPage]);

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

  const canLoadMore = total !== null ? rawItems.length < total : rawItems.length >= PAGE_SIZE;

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1160px] jf-stagger">
        {/* Top bar */}
        <div className="jf-fade-up flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
            >
              {p.common.backHome}
            </button>
            <h1 className="mt-2 display-section text-[var(--text-primary)]">{p.jobs.title}</h1>
            <p className="mt-2 text-base text-[var(--text-secondary)] max-w-[58ch]">
              {p.jobs.subtitle}
            </p>
            {!TEEN_STAGE_ENABLED && (
              <p className="mt-2 text-xs font-semibold text-[var(--text-muted)]">
                {p.jobs.teenNotice}
              </p>
            )}
          </div>

          {configured && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isSignedIn ? (
                <a
                  href="/deals"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/deals');
                  }}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)] transition-colors"
                >
                  {p.common.dealsLink}
                </a>
              ) : (
                <a
                  href="/login?next=/jobs"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/login?next=/jobs');
                  }}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-sm font-bold transition-colors"
                >
                  {p.common.loginLink}
                </a>
              )}
            </div>
          )}
        </div>

        {/* Unconfigured state */}
        {!configured ? (
          <section className="jf-fade-up mt-10 p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] max-w-[680px]">
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
              {p.common.unavailableTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {p.common.unavailableDesc}
            </p>
          </section>
        ) : (
          <>
            {/* Filters */}
            <section
              aria-label={p.jobs.title}
              className="jf-fade-up mt-8 p-5 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
            >
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder={p.jobs.searchPlaceholder}
                  aria-label={p.jobs.searchPlaceholder}
                  className="w-full min-h-[44px] pl-11 pr-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="block">
                  <span className="block text-xs font-bold text-[var(--text-muted)] mb-1">
                    {p.jobs.formatLabel}
                  </span>
                  <select
                    value={filters.workFormat}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, workFormat: e.target.value as WorkFormat | 'all' }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="all">{p.common.all}</option>
                    <option value="remote">{p.workFormats.remote}</option>
                    <option value="office">{p.workFormats.office}</option>
                    <option value="hybrid">{p.workFormats.hybrid}</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-bold text-[var(--text-muted)] mb-1">
                    {p.jobs.typeLabel}
                  </span>
                  <select
                    value={filters.employmentType}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        employmentType: e.target.value as EmploymentType | 'all',
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="all">{p.common.all}</option>
                    <option value="full">{p.employmentTypes.full}</option>
                    <option value="part">{p.employmentTypes.part}</option>
                    <option value="project">{p.employmentTypes.project}</option>
                    <option value="internship">{p.employmentTypes.internship}</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-bold text-[var(--text-muted)] mb-1">
                    {p.jobs.cityLabel}
                  </span>
                  <select
                    value={filters.city}
                    onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
                    className="w-full min-h-[44px] px-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="all">{p.common.all}</option>
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-bold text-[var(--text-muted)] mb-1">
                    {p.jobs.categoryLabel}
                  </span>
                  <select
                    value={filters.category}
                    onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                    className="w-full min-h-[44px] px-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="all">{p.common.all}</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {(filters.tag || hasActiveFilters) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {filters.tag && (
                    <button
                      type="button"
                      onClick={() => setFilters((f) => ({ ...f, tag: '' }))}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full bg-[#17BEFF]/20 border border-[#17BEFF]/50 text-xs font-bold text-[var(--text-primary)]"
                    >
                      <span>#{filters.tag}</span>
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => setFilters(EMPTY_VACANCY_FILTERS)}
                      className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      {p.common.resetFilters}
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Error state */}
            {error && (
              <div
                role="alert"
                className="mt-6 p-5 rounded-[16px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-sm font-semibold text-[var(--text-primary)]">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadPage(0, false)}
                  className="min-h-[44px] px-4 rounded-full border border-[#FF5C7A]/60 text-xs font-bold text-[var(--text-primary)]"
                >
                  {p.common.retry}
                </button>
              </div>
            )}

            {/* Loading skeletons */}
            {loading ? (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className="p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3"
                  >
                    <div className="jf-skeleton h-10 w-3/4 rounded-[10px]" />
                    <div className="jf-skeleton h-6 w-full rounded-[8px]" />
                    <div className="jf-skeleton h-4 w-1/2 rounded-[8px]" />
                    <div className="jf-skeleton h-10 w-full rounded-full mt-4" />
                  </div>
                ))}
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="mt-8 p-10 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center">
                <p className="text-base font-bold text-[var(--text-primary)]">
                  {hasActiveFilters ? p.jobs.emptyFiltered : p.jobs.emptyTitle}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY_VACANCY_FILTERS)}
                    className="mt-4 min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] text-sm font-bold text-[var(--text-primary)]"
                  >
                    {p.common.resetFilters}
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {visibleItems.map((v) => {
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
                        className="h-full flex flex-col justify-between p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#17BEFF]/60 transition-colors"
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
                                  className="w-10 h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] flex items-center justify-center text-[#17BEFF] shrink-0"
                                >
                                  <Building2 className="w-5 h-5" />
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
                              <span className="px-2.5 py-1 rounded-full border border-[var(--border-strong)] text-[11px] font-bold text-[#17BEFF] shrink-0">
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
                              className="hover:text-[#17BEFF] transition-colors"
                            >
                              {loc.title}
                            </a>
                          </h2>

                          <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                            <span className="px-2.5 py-1 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                              {p.workFormats[v.work_format]}
                            </span>
                            <span className="px-2.5 py-1 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                              {p.employmentTypes[v.employment_type]}
                            </span>
                            {v.city && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]">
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
                              {v.tags.slice(0, 4).map((tag) => (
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
                              {p.jobs.validUntil}: {formatShortDate(v.valid_through, lang)}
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
                            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-full bg-[#0A63FF]/15 hover:bg-[#0A63FF] border border-[#0A63FF]/40 text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:text-white transition-colors shrink-0"
                          >
                            {p.jobs.detailsBtn}
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {canLoadMore && (
                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => void loadPage(rawItems.length, true)}
                      className="min-h-[44px] px-7 py-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)] disabled:opacity-50"
                    >
                      {loadingMore ? p.common.loading : p.jobs.loadMore}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default JobsPage;
