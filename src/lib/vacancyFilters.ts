import type { Lang } from '../config';
import type { Company, EmploymentType, Vacancy, WorkFormat } from '../types/db';
import { matchesSearchQuery } from '../utils/search';

export interface VacancyFilterState {
  query: string;
  workFormat: WorkFormat | 'all';
  employmentType: EmploymentType | 'all';
  city: string;
  category: string;
  tag: string;
}

export const EMPTY_VACANCY_FILTERS: VacancyFilterState = {
  query: '',
  workFormat: 'all',
  employmentType: 'all',
  city: 'all',
  category: 'all',
  tag: '',
};

export function isVacancyExpired(validThrough: string | null | undefined, nowMs = Date.now()): boolean {
  if (!validThrough) return false;
  const ts = Date.parse(validThrough);
  if (Number.isNaN(ts)) return false;
  return ts < nowMs;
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

export function filterAndSortVacancies<T extends Vacancy & { company?: Company | null }>(
  items: T[],
  filters: VacancyFilterState,
  _lang: Lang,
  teenStageEnabled = false,
  nowMs = Date.now()
): T[] {
  return items
    .filter((v) => {
      if (!isVacancyPubliclyVisible(v, nowMs, teenStageEnabled)) return false;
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
      const tsA = Date.parse(a.published_at || a.created_at || '') || 0;
      const tsB = Date.parse(b.published_at || b.created_at || '') || 0;
      return tsB - tsA;
    });
}
