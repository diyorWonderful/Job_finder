import { describe, expect, it } from 'vitest';
import { parseLocation, sanitizeNextPath } from './router';

describe('router parseLocation', () => {
  it('parses home, calm, jobs, login, deals, admin, and 404 routes', () => {
    expect(parseLocation('/')).toEqual({ kind: 'home', pathname: '/' });
    expect(parseLocation('/support')).toEqual({ kind: 'calm', pathname: '/support', route: '/support' });
    expect(parseLocation('/jobs')).toEqual({ kind: 'jobs', pathname: '/jobs' });
    expect(parseLocation('/jobs/ui-designer')).toEqual({
      kind: 'job-detail',
      pathname: '/jobs/ui-designer',
      slug: 'ui-designer',
    });
    expect(parseLocation('/login', '?next=/jobs/ui-designer')).toEqual({
      kind: 'login',
      pathname: '/login',
      nextPath: '/jobs/ui-designer',
    });
    expect(parseLocation('/deals')).toEqual({ kind: 'deals', pathname: '/deals' });
    expect(parseLocation('/deals/abc-123')).toEqual({
      kind: 'deal-detail',
      pathname: '/deals/abc-123',
      id: 'abc-123',
    });
    expect(parseLocation('/admin')).toEqual({ kind: 'admin', pathname: '/admin', section: '' });
    expect(parseLocation('/admin/vacancies')).toEqual({
      kind: 'admin',
      pathname: '/admin/vacancies',
      section: 'vacancies',
    });
    expect(parseLocation('/unknown-path').kind).toBe('not-found');
    expect(parseLocation('/admin/nope').kind).toBe('not-found');
  });

  it('prevents open redirects in sanitizeNextPath', () => {
    expect(sanitizeNextPath('https://evil.com')).toBe('/jobs');
    expect(sanitizeNextPath('//evil.com')).toBe('/jobs');
    expect(sanitizeNextPath('/deals/42')).toBe('/deals/42');
  });
});
