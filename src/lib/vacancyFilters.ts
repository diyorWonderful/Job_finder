import type { Lang } from '../config';
import type { Company, EmploymentType, Vacancy, WorkFormat } from '../types/db';
import { matchesSearchQuery } from '../utils/search';

export type VacancySortMode = 'newest' | 'expiring';

export interface VacancyFilterState {
  query: string;
  workFormat: WorkFormat | 'all';
  employmentType: EmploymentType | 'all';
  city: string;
  category: string;
  tag: string;
  sort?: VacancySortMode;
  savedOnly?: boolean;
}

export const EMPTY_VACANCY_FILTERS: VacancyFilterState = {
  query: '',
  workFormat: 'all',
  employmentType: 'all',
  city: 'all',
  category: 'all',
  tag: '',
  sort: 'newest',
  savedOnly: false,
};

const MS_DAY = 86_400_000;
const NEW_WINDOW_MS = 3 * MS_DAY;
const EXPIRING_WINDOW_MS = 7 * MS_DAY;
const VALID_FORMATS: readonly string[] = ['all', 'remote', 'office', 'hybrid'];
const VALID_TYPES: readonly string[] = ['all', 'full', 'part', 'project', 'internship'];

export function isVacancyExpired(validThrough: string | null | undefined, nowMs = Date.now()): boolean {
  if (!validThrough) return false;
  const ts = Date.parse(validThrough);
  if (Number.isNaN(ts)) return false;
  return ts < nowMs;
}

export function isVacancyNew(publishedAt: string | null | undefined, nowMs = Date.now()): boolean {
  if (!publishedAt) return false;
  const ts = Date.parse(publishedAt);
  if (Number.isNaN(ts)) return false;
  const ageMs = nowMs - ts;
  return ageMs >= -5 * 60_000 && ageMs <= NEW_WINDOW_MS;
}

export function isVacancyExpiringSoon(validThrough: string | null | undefined, nowMs = Date.now()): boolean {
  if (!validThrough) return false;
  const ts = Date.parse(validThrough);
  if (Number.isNaN(ts)) return false;
  const remainingMs = ts - nowMs;
  return remainingMs > 0 && remainingMs <= EXPIRING_WINDOW_MS;
}

export function isVacancyPubliclyVisible(
  v: Vacancy,
  nowMs = Date.now(),
  teenStageEnabled = false
): boolean {
  if (v.status !== 'published') return false;
  if (isVacancyExpired(v.valid_through, nowMs)) return false;
  if (!teenStageEnabled && (v.min_age ?? 18) < 18) return false;
  return true;
}

export function getLocalizedVacancyText(
  v: Vacancy,
  lang: Lang
): {
  title: string;
  summary: string;
  description: string;
  requirements: string;
  conditions: string;
  fallbackToRu: boolean;
} {
  if (lang === 'uz') {
    const missingUz = !v.title_uz?.trim() || !v.description_uz?.trim();
    return {
      title: v.title_uz?.trim() || v.title_ru,
      summary: v.summary_uz?.trim() || v.summary_ru || '',
      description: v.description_uz?.trim() || v.description_ru,
      requirements: v.requirements_uz?.trim() || v.requirements_ru || '',
      conditions: v.conditions_uz?.trim() || v.conditions_ru || '',
      fallbackToRu: missingUz,
    };
  }

  return {
    title: v.title_ru,
    summary: v.summary_ru || '',
    description: v.description_ru,
    requirements: v.requirements_ru || '',
    conditions: v.conditions_ru || '',
    fallbackToRu: false,
  };
}

export function parseVacancyFiltersFromSearch(search: string): VacancyFilterState {
  const params = new URLSearchParams(search);
  const rawFormat = params.get('format') || 'all';
  const rawType = params.get('type') || 'all';
  const rawSort = params.get('sort') || 'newest';

  return {
    query: params.get('q') || '',
    workFormat: (VALID_FORMATS.includes(rawFormat) ? rawFormat : 'all') as WorkFormat | 'all',
    employmentType: (VALID_TYPES.includes(rawType) ? rawType : 'all') as EmploymentType | 'all',
    city: params.get('city') || 'all',
    category: params.get('cat') || 'all',
    tag: params.get('tag') || '',
    sort: rawSort === 'expiring' ? 'expiring' : 'newest',
    savedOnly: params.get('saved') === '1',
  };
}

export function serializeVacancyFiltersToSearch(
  filters: VacancyFilterState,
  existingSearch = ''
): string {
  const params = new URLSearchParams(existingSearch);
  const managedKeys = ['q', 'format', 'type', 'city', 'cat', 'tag', 'sort', 'saved'];
  managedKeys.forEach((k) => params.delete(k));

  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.workFormat !== 'all') params.set('format', filters.workFormat);
  if (filters.employmentType !== 'all') params.set('type', filters.employmentType);
  if (filters.city !== 'all') params.set('city', filters.city);
  if (filters.category !== 'all') params.set('cat', filters.category);
  if (filters.tag) params.set('tag', filters.tag);
  if (filters.sort === 'expiring') params.set('sort', 'expiring');
  if (filters.savedOnly) params.set('saved', '1');

  const str = params.toString();
  return str ? `?${str}` : '';
}

export function filterAndSortVacancies<T extends Vacancy & { company?: Company | null }>(
  items: T[],
  filters: VacancyFilterState,
  _lang: Lang,
  teenStageEnabled = false,
  nowMs = Date.now(),
  savedIds?: ReadonlySet<string>
): T[] {
  const sortMode: VacancySortMode = filters.sort ?? 'newest';

  return items
    .filter((v) => {
      if (!isVacancyPubliclyVisible(v, nowMs, teenStageEnabled)) return false;
      if (filters.savedOnly && !savedIds?.has(v.id)) return false;
      if (filters.workFormat !== 'all' && v.work_format !== filters.workFormat) return false;
      if (filters.employmentType !== 'all' && v.employment_type !== filters.employmentType) return false;
      if (filters.city !== 'all' && (v.city || '').toLowerCase() !== filters.city.toLowerCase()) {
        return false;
      }
      if (
        filters.category !== 'all' &&
        (v.category || '').toLowerCase() !== filters.category.toLowerCase()
      ) {
        return false;
      }
      if (filters.tag) {
        const needle = filters.tag.toLowerCase();
        const hasTag = Array.isArray(v.tags) && v.tags.some((t) => t.toLowerCase() === needle);
        if (!hasTag) return false;
      }

      if (filters.query.trim()) {
        const fields = [
          v.title_ru,
          v.title_uz || '',
          v.summary_ru || '',
          v.summary_uz || '',
          v.company?.name || '',
          v.city || '',
          v.category || '',
          ...(Array.isArray(v.tags) ? v.tags : []),
        ];
        if (!matchesSearchQuery(filters.query, fields)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (sortMode === 'expiring') {
        const expA = a.valid_through ? Date.parse(a.valid_through) : Number.NaN;
        const expB = b.valid_through ? Date.parse(b.valid_through) : Number.NaN;
        const validA = !Number.isNaN(expA);
        const validB = !Number.isNaN(expB);
        if (validA && validB && expA !== expB) return expA - expB;
        if (validA && !validB) return -1;
        if (!validA && validB) return 1;
      }
      const tsA = Date.parse(a.published_at || a.created_at || '') || 0;
      const tsB = Date.parse(b.published_at || b.created_at || '') || 0;
      return tsB - tsA;
    });
}
