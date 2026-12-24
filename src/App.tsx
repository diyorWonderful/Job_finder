import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { I18nProvider, useI18n } from './i18n';
import { MotionProvider, useMotionMode } from './motion/MotionProvider';
import { ThemeProvider } from './utils/theme';
import { RouterProvider, useRouter } from './utils/router';
import { initScrollEngine, smoothScrollTo } from './utils/scrollEngine';
import { BackgroundGradient } from './three/BackgroundGradient';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ScrollProgress } from './components/ScrollProgress';
import { Header } from './components/Header';
import { HeroDive } from './sections/HeroDive';
import { RoadmapSection } from './sections/RoadmapSection';
import { ChecklistSection } from './sections/ChecklistSection';
import { RequestBoardSection } from './sections/RequestBoardSection';
import { OfferScannerSection } from './sections/OfferScannerSection';
import { SafetySection } from './sections/SafetySection';
import { StagesSection } from './sections/StagesSection';
import { RolesSection } from './sections/RolesSection';
import { AcademySection } from './sections/AcademySection';
import { MarqueeFaqFooter } from './sections/MarqueeFaqFooter';
import { CalmPages } from './pages/CalmPages';
import { Debug3DOverlay } from './three/Debug3DOverlay';
import { SeoHead } from './components/SeoHead';
import { detectQualityTier } from './three/quality';

const LazyScene3DBackground = React.lazy(() => import('./three/Scene3DBackground'));
const LazyJobsPage = React.lazy(() => import('./pages/JobsPage'));
const LazyJobDetailPage = React.lazy(() => import('./pages/JobDetailPage'));
const LazyLoginPage = React.lazy(() => import('./pages/LoginPage'));
const LazyRegisterPage = React.lazy(() => import('./pages/RegisterPage'));
const LazyVerifyEmailPage = React.lazy(() => import('./pages/VerifyEmailPage'));
const LazyForgotPasswordPage = React.lazy(() => import('./pages/ForgotPasswordPage'));
const LazyResetPasswordPage = React.lazy(() => import('./pages/ResetPasswordPage'));
const LazyAccountRouter = React.lazy(() => import('./pages/AccountRouter'));
const LazyStatusPage = React.lazy(() => import('./pages/StatusPage'));
const LazyDealsPage = React.lazy(() => import('./pages/DealsPage'));
const LazyDealDetailPage = React.lazy(() => import('./pages/DealDetailPage'));
const LazyAdminApp = React.lazy(() => import('./pages/admin/AdminApp'));

const PageSkeletonFallback: React.FC = () => (
  <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
    <div className="mx-auto max-w-[1160px] space-y-4">
      <div className="jf-skeleton h-10 w-56 rounded-[12px]" />
      <div className="jf-skeleton h-5 w-80 max-w-full rounded-[8px]" />
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="jf-skeleton h-44 rounded-[20px]" />
        <div className="jf-skeleton h-44 rounded-[20px]" />
        <div className="jf-skeleton h-44 rounded-[20px]" />
      </div>
    </div>
  </div>
);

const AppShell: React.FC = () => {
  const { route, parsed, pathname } = useRouter();
  const { t } = useI18n();
  const {
    isFull,
    isReduced,
    isSafeMode,
    hasWebGL,
    showFpsNotice,
    restoreFromFpsLite,
    dismissFpsNotice,
  } = useMotionMode();

  const isHome = parsed.kind === 'home';
  const isJobsRoute = parsed.kind === 'jobs' || parsed.kind === 'job-detail';
  const isAdmin = parsed.kind === 'admin';
  const [footerNearView, setFooterNearView] = useState(false);
  const [scene3dMounted, setScene3dMounted] = useState(false);
  const [scene3dReady, setScene3dReady] = useState(false);
  const [footerCanvasMounted, setFooterCanvasMounted] = useState(false);
  const [hydratedAfterPaint, setHydratedAfterPaint] = useState(false);
  const [qualityTier] = useState(() => detectQualityTier());

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setHydratedAfterPaint(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    return initScrollEngine(isReduced || isSafeMode || isAdmin);
  }, [isReduced, isSafeMode, isAdmin]);

  // Mutual exclusion between site-wide 3D background and FooterLogoCanvas (<= 2 live WebGL contexts)
  useEffect(() => {
    if (!isHome) {
      setFooterNearView(false);
      return;
    }
    const footerEl = document.getElementById('site-footer');
    if (!footerEl || typeof IntersectionObserver === 'undefined') {
      setFooterNearView(false);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setFooterNearView(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(footerEl);
    return () => observer.disconnect();
  }, [isHome]);

  const handleSceneActiveChange = useCallback((mounted: boolean) => {
    setScene3dMounted(mounted);
  }, []);

  const handleSceneReadyChange = useCallback((ready: boolean) => {
    setScene3dReady(ready);
  }, []);

  const handleFooterWebglChange = useCallback((mounted: boolean) => {
    setFooterCanvasMounted(mounted);
  }, []);

  const scrollToNext = () => {
    smoothScrollTo('#roadmap');
  };

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
        <SeoHead route={route} pathname={pathname} />
        <Suspense
          fallback={
            <div className="min-h-screen p-8 space-y-4">
              <div className="jf-skeleton h-9 w-56 rounded-[10px]" />
              <div className="jf-skeleton h-64 w-full rounded-[16px]" />
            </div>
          }
        >
          <LazyAdminApp section={parsed.section} />
        </Suspense>
      </div>
    );
  }

  const canAttempt3D =
    hydratedAfterPaint && isHome && isFull && !isSafeMode && hasWebGL && qualityTier !== 'low';
  const shouldActivate3D = canAttempt3D && !footerNearView && !footerCanvasMounted;

  const renderPageContent = () => {
    switch (parsed.kind) {
      case 'home':
        return (
          <>
            <HeroDive show3DLens={scene3dReady} onScrollToBoard={scrollToNext} />
            <RoadmapSection />
            <ChecklistSection />
            <RequestBoardSection />
            <OfferScannerSection />
            <SafetySection />
            <StagesSection />
            <RolesSection />
            <AcademySection />
            <MarqueeFaqFooter
              canMountFooterWebGL={isHome && footerNearView && !scene3dMounted}
              onFooterWebglActiveChange={handleFooterWebglChange}
            />
          </>
        );
      case 'calm':
        return <CalmPages route={parsed.route} />;
      case 'jobs':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyJobsPage />
          </Suspense>
        );
      case 'job-detail':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyJobDetailPage slug={parsed.slug} />
          </Suspense>
        );
      case 'login':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyLoginPage nextPath={parsed.nextPath} />
          </Suspense>
        );
      case 'register':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyRegisterPage />
          </Suspense>
        );
      case 'verify-email':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyVerifyEmailPage initialEmail={parsed.email} />
          </Suspense>
        );
      case 'forgot-password':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyForgotPasswordPage />
          </Suspense>
        );
      case 'reset-password':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyResetPasswordPage />
          </Suspense>
        );
      case 'account':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyAccountRouter section={parsed.section} />
          </Suspense>
        );
      case 'status':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyStatusPage />
          </Suspense>
        );
      case 'deals':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyDealsPage />
          </Suspense>
        );
      case 'deal-detail':
        return (
          <Suspense fallback={<PageSkeletonFallback />}>
            <LazyDealDetailPage dealId={parsed.id} />
          </Suspense>
        );
      default:
        return <CalmPages route="/404" />;
    }
  };

  return (
    <div className="relative min-h-screen">
      <SeoHead route={route} pathname={pathname} />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[var(--z-toast)] focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#17BEFF] focus:text-[#020F4A] focus:font-bold"
      >
        {t.nav.skipToContent}
      </a>

      {/* Layer -2: global ShaderGradient / CSS fallback (enabled on home and /jobs showcase) */}
      <ErrorBoundary fallback={null}>
        <BackgroundGradient active={isHome || isJobsRoute} />
      </ErrorBoundary>

      {/* Layer -1: live site-wide R3F 3D background (unmounts cleanly near footer or off-home) */}
      {canAttempt3D && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <LazyScene3DBackground
              active={shouldActivate3D}
              onActiveChange={handleSceneActiveChange}
              onReadyChange={handleSceneReadyChange}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      <div
        aria-hidden="true"
        className="fixed inset-0 film-grain opacity-[0.38] pointer-events-none"
        style={{ zIndex: 'var(--z-grain)' }}
      />

      <ScrollProgress />
      <Header />

      <main id="main-content" tabIndex={-1} className="relative z-[1]">
        {renderPageContent()}
      </main>

      {showFpsNotice && (
        <div
          role="status"
          aria-live="polite"
          data-testid="fps-auto-lite-toast"
          style={{ zIndex: 'var(--z-toast)' }}
          className="fixed bottom-4 right-4 max-w-[min(100vw-2rem,24rem)] px-4 py-2.5 rounded-full liquid-glass-surface flex items-center gap-3 text-xs font-semibold text-[var(--text-primary)]"
        >
          <span>{t.controls.autoLiteNotice}</span>
          <button
            type="button"
            onClick={restoreFromFpsLite}
            className="px-3 py-1.5 min-h-[2.75rem] rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white font-bold whitespace-nowrap"
          >
            {t.controls.restoreFull}
          </button>
          <button
            type="button"
            onClick={dismissFpsNotice}
            aria-label={t.controls.dismiss}
            className="px-2 py-1.5 min-h-[2.75rem] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            ×
          </button>
        </div>
      )}

      {import.meta.env.DEV && <Debug3DOverlay />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <I18nProvider>
        <MotionProvider>
          <MotionConfig reducedMotion="user">
            <RouterProvider>
              <AppShell />
            </RouterProvider>
          </MotionConfig>
        </MotionProvider>
      </I18nProvider>
    </ThemeProvider>
  );
};
