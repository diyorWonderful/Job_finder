import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AppRoute } from '../config';

import { smoothScrollTo } from './scrollEngine';

const VALID_ROUTES: readonly AppRoute[] = ['/', '/rules', '/safety', '/privacy', '/support'];

function parseRoute(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return (VALID_ROUTES.includes(normalized as AppRoute) ? normalized : '/404') as AppRoute;
}

interface RouterContextValue {
  route: AppRoute;
  navigate: (to: AppRoute, hash?: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window === 'undefined') return '/';
    return parseRoute(window.location.pathname);
  });

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: AppRoute, hash?: string) => {
    const performUpdate = () => {
      if (window.location.pathname !== to) {
        window.history.pushState({}, '', hash ? `${to}${hash}` : to);
        setRoute(to);
      } else if (hash) {
        window.history.replaceState({}, '', `${to}${hash}`);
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

  const value = useMemo(() => ({ route, navigate }), [route, navigate]);

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
};

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used within RouterProvider');
  }
  return ctx;
}
