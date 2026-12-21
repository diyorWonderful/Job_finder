import { describe, expect, it } from 'vitest';
import { extractDbErrorCode, translateDbError } from './dbErrors';

describe('dbErrors translation', () => {
  it('extracts known DB RPC error codes', () => {
    expect(extractDbErrorCode({ message: 'CONTACT_INFO_BLOCKED: phone found' })).toBe('CONTACT_INFO_BLOCKED');
    expect(extractDbErrorCode({ message: 'DEADLINE_IN_PAST' })).toBe('DEADLINE_IN_PAST');
    expect(extractDbErrorCode({ code: '23505' })).toBe('UNIQUE_VIOLATION');
    expect(extractDbErrorCode({ code: '42501' })).toBe('FORBIDDEN');
  });

  it('translates errors to readable RU and UZ text', () => {
    expect(translateDbError('CONTACT_INFO_BLOCKED', 'ru')).toContain('Контакты, ссылки');
    expect(translateDbError('CONTACT_INFO_BLOCKED', 'uz')).toContain('Kontaktlar');
    expect(translateDbError('DEADLINE_IN_PAST', 'ru')).toContain('прошлом');
    expect(translateDbError('NOTHING_TO_CONFIRM', 'ru')).toContain('нет предложенного срока');
    expect(translateDbError('REASON_REQUIRED', 'ru')).toContain('причину');
    expect(translateDbError('FORBIDDEN', 'uz')).toContain('ruxsat');
  });
});
