import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AppRoute } from '../config';
import { smoothScrollTo } from './scrollEngine';

export const ADMIN_SECTIONS = [
  '',
  'vacancies',
  'companies',
  'applications',
  'deals',
  'reports',
  'users',
  'content',
  'settings',
  'audit',
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number];

export type AccountSection = '' | 'employer' | 'security';

export type ParsedRoute =
  | { kind: 'home'; pathname: '/' }
  | { kind: 'calm'; pathname: '/rules' | '/safety' | '/privacy' | '/support'; route: '/rules' | '/safety' | '/privacy' | '/support' }
  | { kind: 'jobs'; pathname: '/jobs' }
  | { kind: 'job-detail'; pathname: string; slug: string }
  | { kind: 'login'; pathname: '/login'; nextPath: string }
  | { kind: 'register'; pathname: '/register' }
  | { kind: 'verify-email'; pathname: '/verify-email'; email: string }
  | { kind: 'forgot-password'; pathname: '/forgot-password' }
  | { kind: 'reset-password'; pathname: '/reset-password' }
  | { kind: 'account'; pathname: string; section: AccountSection }
  | { kind: 'status'; pathname: '/status' }
  | { kind: 'deals'; pathname: '/deals' }
  | { kind: 'deal-detail'; pathname: string; id: string }
  | { kind: 'admin'; pathname: string; section: AdminSection }
  | { kind: 'not-found'; pathname: string };

export function sanitizeNextPath(raw: string | null | undefined, fallback = '/jobs'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  return trimmed;
}

export function parseLocation(pathname: string, search = ''): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';

  if (clean === '/') return { kind: 'home', pathname: '/' };
  if (clean === '/rules' || clean === '/safety' || clean === '/privacy' || clean === '/support') {
    return { kind: 'calm', pathname: clean, route: clean };
  }
  if (clean === '/jobs') return { kind: 'jobs', pathname: '/jobs' };
  if (clean.startsWith('/jobs/')) {
    const rest = clean.slice('/jobs/'.length);
    if (rest && !rest.includes('/')) {
      try {
        return { kind: 'job-detail', pathname: clean, slug: decodeURIComponent(rest) };
      } catch {
        return { kind: 'job-detail', pathname: clean, slug: rest };
      }
    }
    return { kind: 'not-found', pathname: clean };
  }
  if (clean === '/login') {
    const params = new URLSearchParams(search);
    return { kind: 'login', pathname: '/login', nextPath: sanitizeNextPath(params.get('next'), '/account') };
  }
  if (clean === '/register') return { kind: 'register', pathname: '/register' };
  if (clean === '/verify-email') {
    const params = new URLSearchParams(search);
    return { kind: 'verify-email', pathname: '/verify-email', email: (params.get('email') ?? '').trim() };
  }
  if (clean === '/forgot-password') return { kind: 'forgot-password', pathname: '/forgot-password' };
  if (clean === '/reset-password') return { kind: 'reset-password', pathname: '/reset-password' };
  if (clean === '/account') return { kind: 'account', pathname: '/account', section: '' };
  if (clean === '/account/employer') return { kind: 'account', pathname: '/account/employer', section: 'employer' };
  if (clean === '/account/security') return { kind: 'account', pathname: '/account/security', section: 'security' };
  if (clean === '/status') return { kind: 'status', pathname: '/status' };
  if (clean === '/deals') return { kind: 'deals', pathname: '/deals' };
  if (clean.startsWith('/deals/')) {
    const rest = clean.slice('/deals/'.length);
    if (rest && !rest.includes('/')) {
      try {
        return { kind: 'deal-detail', pathname: clean, id: decodeURIComponent(rest) };
      } catch {
        return { kind: 'deal-detail', pathname: clean, id: rest };
      }
    }
    return { kind: 'not-found', pathname: clean };
  }
  if (clean === '/admin') {
    return { kind: 'admin', pathname: '/admin', section: '' };
  }
  if (clean.startsWith('/admin/')) {
    const rest = clean.slice('/admin/'.length);
    if ((ADMIN_SECTIONS as readonly string[]).includes(rest)) {
      return { kind: 'admin', pathname: clean, section: rest as AdminSection };
    }
    return { kind: 'not-found', pathname: clean };
  }
  return { kind: 'not-found', pathname: clean };
}

function toLegacyRoute(parsed: ParsedRoute): AppRoute {
  switch (parsed.kind) {
    case 'home':
      return '/';
    case 'calm':
      return parsed.route;
    case 'jobs':
    case 'job-detail':
      return '/jobs';
    case 'login':
      return '/login';
    case 'register':
      return '/register';
    case 'verify-email':
      return '/verify-email';
    case 'forgot-password':
      return '/forgot-password';
    case 'reset-password':
      return '/reset-password';
    case 'account':
      return '/account';
    case 'status':
      return '/status';
    case 'deals':
    case 'deal-detail':
      return '/deals';
    case 'admin':
      return '/admin';
    default:
      return '/404';
  }
}

interface RouterContextValue {
  route: AppRoute;
  parsed: ParsedRoute;
  pathname: string;
  search: string;
  navigate: (to: string, hash?: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loc, setLoc] = useState<{ pathname: string; search: string }>(() => {
    if (typeof window === 'undefined') return { pathname: '/', search: '' };
    return { pathname: window.location.pathname, search: window.location.search };
  });

  useEffect(() => {
    const onPopState = () => {
      setLoc({ pathname: window.location.pathname, search: window.location.search });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string, hash?: string) => {
    const [rawPath, rawQuery = ''] = to.split('?');
    const nextPathname = rawPath || '/';
    const nextSearch = rawQuery ? `?${rawQuery}` : '';
    const fullUrl = hash ? `${nextPathname}${nextSearch}${hash}` : `${nextPathname}${nextSearch}`;

    const performUpdate = () => {
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (currentFull !== `${nextPathname}${nextSearch}`) {
        window.history.pushState({}, '', fullUrl);
        setLoc({ pathname: nextPathname, search: nextSearch });
      } else if (hash) {
        window.history.replaceState({}, '', fullUrl);
      }

      if (hash) {
        window.requestAnimationFrame(() => {
          smoothScrollTo(hash);
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    const isReduced = document.documentElement.getAttribute('data-motion') === 'reduced';
    if (!isReduced && typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(performUpdate);
    } else {
      performUpdate();
    }
  }, []);

  const parsed = useMemo(() => parseLocation(loc.pathname, loc.search), [loc.pathname, loc.search]);
  const route = useMemo(() => toLegacyRoute(parsed), [parsed]);

  const value = useMemo(
    () => ({
      route,
      parsed,
      pathname: loc.pathname,
      search: loc.search,
      navigate,
    }),
    [route, parsed, loc.pathname, loc.search, navigate]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
};

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used within RouterProvider');
  }
  return ctx;
}
