import { describe, expect, it } from 'vitest';
import { toDate, toIsoString } from './firestoreTimestamp';
import { buildQuerySearchTokens, buildVacancySearchTokens, transliterateToLatin } from './searchTokens';

describe('searchTokens & firestoreTimestamp', () => {
  it('transliterates Russian and Uzbek Cyrillic words to Latin', () => {
    expect(transliterateToLatin('Дизайнер')).toBe('dizayner');
    expect(transliterateToLatin('Тошкент')).toBe('toshkent');
    expect(transliterateToLatin('Қўқон')).toBe('qoqon');
  });

  it('builds deduplicated capped vacancy tokens including tags', () => {
    const tokens = buildVacancySearchTokens([
      'UI Дизайнер баннеров',
      'Toshkent',
      ['figma', 'telegram', 'дизайн'],
    ]);
    expect(tokens).toContain('дизайнер');
    expect(tokens).toContain('dizayner');
    expect(tokens).toContain('toshkent');
    expect(tokens).toContain('figma');
    expect(tokens.length).toBeLessThanOrEqual(60);
  });

  it('caps query tokens to Firestore array-contains-any limit (30)', () => {
    const longQuery = Array.from({ length: 40 }, (_, i) => `слово${i}`).join(' ');
    expect(buildQuerySearchTokens(longQuery).length).toBeLessThanOrEqual(30);
  });

  it('converts Firestore Timestamp-like objects, Dates, and ISO strings uniformly', () => {
    const d = new Date('2026-12-25T10:00:00.000Z');
    const tsLike = { toDate: () => d };
    const serialized = { seconds: Math.floor(d.getTime() / 1000), nanoseconds: 0 };

    expect(toIsoString(tsLike)).toBe(d.toISOString());
    expect(toIsoString(serialized)).toBe(d.toISOString());
    expect(toIsoString(d)).toBe(d.toISOString());
    expect(toIsoString(d.toISOString())).toBe(d.toISOString());
    expect(toDate(null)).toBeNull();
    expect(toDate('invalid-date')).toBeNull();
  });
});
