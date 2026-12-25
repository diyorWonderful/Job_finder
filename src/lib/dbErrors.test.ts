import { describe, expect, it } from 'vitest';
import { extractDbErrorCode, translateDbError } from './dbErrors';

describe('dbErrors translation (Firestore & Auth)', () => {
  it('extracts Firestore, Firebase Auth, and domain error codes', () => {
    expect(extractDbErrorCode({ code: 'permission-denied' })).toBe('FORBIDDEN');
    expect(extractDbErrorCode({ code: 'unauthenticated' })).toBe('UNAUTHENTICATED');
    expect(extractDbErrorCode({ code: 'not-found' })).toBe('NOT_FOUND');
    expect(extractDbErrorCode({ code: 'resource-exhausted' })).toBe('RATE_LIMITED');
    expect(extractDbErrorCode({ code: 'unavailable' })).toBe('UNAVAILABLE');
    expect(extractDbErrorCode({ code: 'already-exists' })).toBe('UNIQUE_VIOLATION');
    expect(extractDbErrorCode({ code: 'auth/invalid-credential' })).toBe('INVALID_CREDENTIALS');
    expect(extractDbErrorCode({ code: 'auth/user-not-found' })).toBe('INVALID_CREDENTIALS');
    expect(extractDbErrorCode({ code: 'auth/too-many-requests' })).toBe('RATE_LIMITED');
    expect(extractDbErrorCode({ message: 'CONTACT_INFO_BLOCKED: phone found' })).toBe(
      'CONTACT_INFO_BLOCKED'
    );
  });

  it('translates errors to readable RU and UZ text without revealing account existence', () => {
    expect(translateDbError({ code: 'permission-denied' }, 'ru')).toContain('Недостаточно прав');
    expect(translateDbError({ code: 'permission-denied' }, 'uz')).toContain('ruxsat');
    expect(translateDbError({ code: 'unauthenticated' }, 'ru')).toContain('войди');
    expect(translateDbError({ code: 'resource-exhausted' }, 'ru')).toContain('лимит');
    expect(translateDbError({ code: 'unavailable' }, 'ru')).toContain('недоступен');
    expect(translateDbError({ code: 'not-found' }, 'ru')).toContain('не найдена');
    expect(translateDbError('CONTACT_INFO_BLOCKED', 'ru')).toContain('Контакты, ссылки');
    expect(translateDbError('CONTACT_INFO_BLOCKED', 'uz')).toContain('Kontaktlar');
  });
});
