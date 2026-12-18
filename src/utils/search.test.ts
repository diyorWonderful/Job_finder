import { describe, expect, it } from 'vitest';
import { matchesSearchQuery, normalizeForSearch } from './search';

describe('search transliteration & bilingual matching', () => {
  it('matches "dizayn" against Russian "Дизайн"', () => {
    expect(matchesSearchQuery('dizayn', ['Баннер для кофейни', 'Дизайн'])).toBe(true);
  });

  it('matches "perevod" against "Перевод меню RU → UZ"', () => {
    expect(matchesSearchQuery('perevod', ['Перевод меню RU → UZ', 'Переводы'])).toBe(true);
  });

  it('matches "verstka" against "Обратная связь по вёрстке"', () => {
    expect(matchesSearchQuery('verstka', ['Обратная связь по вёрстке'])).toBe(true);
  });

  it('matches Uzbek Latin apostrophe variants like "o‘smirlar" / "osmirlar"', () => {
    expect(normalizeForSearch("O‘smirlar uchun ish")).toContain('osmirlar');
    expect(matchesSearchQuery('osmirlar', ["O‘smirlar uchun ish"])).toBe(true);
  });

  it('returns false when query does not match any field', () => {
    expect(matchesSearchQuery('blockchain', ['Баннер для кофейни', 'Дизайн'])).toBe(false);
  });
});
