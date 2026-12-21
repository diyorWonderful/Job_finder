import { describe, expect, it } from 'vitest';
import { formatDeadlineWithTz, formatSalaryRange, slugifyTitle } from './formatters';

describe('formatters', () => {
  it('formats deadlines with explicit timezone label in RU and UZ', () => {
    // 2026-12-25T13:00:00Z -> 18:00 in Asia/Tashkent (UTC+5)
    const ru = formatDeadlineWithTz('2026-12-25T13:00:00Z', 'ru', 'Asia/Tashkent');
    const uz = formatDeadlineWithTz('2026-12-25T13:00:00Z', 'uz', 'Asia/Tashkent');
    expect(ru).toBe('до 25.12, 18:00, Ташкент');
    expect(uz).toBe('25.12, 18:00 gacha, Toshkent');
  });

  it('hides salary when salary_visible is false', () => {
    expect(formatSalaryRange(500000, 1000000, 'UZS', false, 'ru')).toBeNull();
    expect(formatSalaryRange(500000, 1000000, 'UZS', true, 'ru')).toContain('UZS');
    expect(formatSalaryRange(null, null, 'UZS', true, 'ru')).toBeNull();
  });

  it('slugifies RU and UZ titles safely', () => {
    expect(slugifyTitle('Дизайнер баннеров')).toBe('dizayner-bannerov');
    expect(slugifyTitle('Tarjimon RU/UZ')).toBe('tarjimon-ru-uz');
  });
});
