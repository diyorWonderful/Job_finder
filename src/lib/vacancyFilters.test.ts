import { describe, expect, it } from 'vitest';
import {
  EMPTY_VACANCY_FILTERS,
  filterAndSortVacancies,
  isVacancyExpiringSoon,
  isVacancyNew,
  isVacancyPubliclyVisible,
  parseVacancyFiltersFromSearch,
  serializeVacancyFiltersToSearch,
} from './vacancyFilters';
import type { Company, Vacancy } from '../types/db';

const makeVacancy = (overrides: Partial<Vacancy> & { company?: Company | null } = {}): Vacancy & { company?: Company | null } => ({
  id: 'v1',
  slug: 'v1',
  company_id: 'c1',
  owner_id: 'u1',
  title_ru: 'Дизайнер баннеров',
  title_uz: 'Banner dizayneri',
  summary_ru: 'Обложки для Telegram',
  summary_uz: 'Telegram uchun muqovalar',
  description_ru: 'Описание задачи',
  description_uz: 'Vazifa tavsifi',
  requirements_ru: null,
  requirements_uz: null,
  conditions_ru: null,
  conditions_uz: null,
  work_format: 'remote',
  employment_type: 'project',
  city: 'Ташкент',
  salary_min: 500000,
  salary_max: 1000000,
  salary_currency: 'UZS',
  salary_visible: true,
  category: 'design',
  tags: ['figma', 'banner'],
  min_age: 18,
  status: 'published',
  is_demo: false,
  published_at: '2026-12-10T10:00:00Z',
  valid_through: '2026-12-30T10:00:00Z',
  company: { id: 'c1', name: 'Studio Alpha', website: null, logo_url: null, verified: true },
  ...overrides,
});

const NOW = Date.parse('2026-12-20T12:00:00Z');

describe('vacancyFilters', () => {
  it('hides draft, archived, expired, and under-18 vacancies by default', () => {
    expect(isVacancyPubliclyVisible(makeVacancy({ status: 'draft' }), NOW, false)).toBe(false);
    expect(isVacancyPubliclyVisible(makeVacancy({ status: 'archived' }), NOW, false)).toBe(false);
    expect(isVacancyPubliclyVisible(makeVacancy({ valid_through: '2026-12-01T00:00:00Z' }), NOW, false)).toBe(false);
    expect(isVacancyPubliclyVisible(makeVacancy({ min_age: 16 }), NOW, false)).toBe(false);
    expect(isVacancyPubliclyVisible(makeVacancy({ min_age: 16 }), NOW, true)).toBe(true);
    expect(isVacancyPubliclyVisible(makeVacancy(), NOW, false)).toBe(true);
  });

  it('supports RU/UZ/translit search and sorts newest first', () => {
    const vOld = makeVacancy({ id: 'old', title_ru: 'Вёрстка сайта', title_uz: 'Sayt verstka', category: 'code', tags: ['html'], published_at: '2026-12-05T10:00:00Z' });
    const vNew = makeVacancy({ id: 'new', title_ru: 'Дизайнер карточек', category: 'design', published_at: '2026-12-15T10:00:00Z' });

    const all = filterAndSortVacancies([vOld, vNew], EMPTY_VACANCY_FILTERS, 'ru', false, NOW);
    expect(all.map((v) => v.id)).toEqual(['new', 'old']);

    const byTranslit = filterAndSortVacancies([vOld, vNew], { ...EMPTY_VACANCY_FILTERS, query: 'dizayn' }, 'ru', false, NOW);
    expect(byTranslit.map((v) => v.id)).toEqual(['new']);
  });

  it('filters by work format, employment type, city, category, and tag', () => {
    const v1 = makeVacancy({ id: '1', work_format: 'remote', city: 'Ташкент', category: 'design', tags: ['figma'] });
    const v2 = makeVacancy({ id: '2', work_format: 'office', employment_type: 'full', city: 'Самарканд', category: 'code', tags: ['python'] });

    const res = filterAndSortVacancies(
      [v1, v2],
      { ...EMPTY_VACANCY_FILTERS, workFormat: 'office', employmentType: 'full', city: 'Самарканд', category: 'code', tag: 'python' },
      'ru',
      false,
      NOW
    );
    expect(res.map((v) => v.id)).toEqual(['2']);
  });

  it('computes New (<= 3d) and ExpiringSoon (<= 7d) date badges accurately', () => {
    expect(isVacancyNew('2026-12-19T12:00:00Z', NOW)).toBe(true); // 1d ago
    expect(isVacancyNew('2026-12-17T12:00:00Z', NOW)).toBe(true); // 3d ago
    expect(isVacancyNew('2026-12-16T12:00:00Z', NOW)).toBe(false); // 4d ago
    expect(isVacancyNew(null, NOW)).toBe(false);

    expect(isVacancyExpiringSoon('2026-12-23T12:00:00Z', NOW)).toBe(true); // 3d left
    expect(isVacancyExpiringSoon('2026-12-27T12:00:00Z', NOW)).toBe(true); // 7d left
    expect(isVacancyExpiringSoon('2026-12-28T12:00:00Z', NOW)).toBe(false); // 8d left
    expect(isVacancyExpiringSoon('2026-12-19T12:00:00Z', NOW)).toBe(false); // expired
    expect(isVacancyExpiringSoon(null, NOW)).toBe(false);
  });

  it('sorts by expiring soonest first and filters savedOnly ids', () => {
    const soon = makeVacancy({ id: 'soon', valid_through: '2026-12-22T00:00:00Z' });
    const later = makeVacancy({ id: 'later', valid_through: '2026-12-30T00:00:00Z' });
    const none = makeVacancy({ id: 'none', valid_through: null });

    const sorted = filterAndSortVacancies(
      [none, later, soon],
      { ...EMPTY_VACANCY_FILTERS, sort: 'expiring' },
      'ru',
      false,
      NOW
    );
    expect(sorted.map((v) => v.id)).toEqual(['soon', 'later', 'none']);

    const saved = filterAndSortVacancies(
      [none, later, soon],
      { ...EMPTY_VACANCY_FILTERS, savedOnly: true },
      'ru',
      false,
      NOW,
      new Set(['later'])
    );
    expect(saved.map((v) => v.id)).toEqual(['later']);
  });

  it('round-trips URL query params while preserving preview/debug3d flags', () => {
    const state = {
      query: 'figma',
      workFormat: 'remote' as const,
      employmentType: 'project' as const,
      city: 'Ташкент',
      category: 'design',
      tag: 'banners',
      sort: 'expiring' as const,
      savedOnly: true,
    };
    const qs = serializeVacancyFiltersToSearch(state, '?preview=1&debug3d=1');
    expect(qs).toContain('preview=1');
    expect(qs).toContain('debug3d=1');
    expect(parseVacancyFiltersFromSearch(qs)).toEqual(state);
  });
});
