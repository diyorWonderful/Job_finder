import React, { Component, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useMotionMode } from '../motion/MotionProvider';
import { useViewportWatch } from '../utils/viewportWatch';
import { detectQualityTier, readQualityProbeInput } from './quality';

const LazyFooterLogoCanvasImpl = React.lazy(() => import('./FooterLogoCanvasImpl'));

class FooterCanvasErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

interface FooterLogoCanvasProps {
  alt: string;
  canMountWebGL?: boolean;
  onWebglActiveChange?: (active: boolean) => void;
}

export const FooterLogoCanvas: React.FC<FooterLogoCanvasProps> = ({
  alt,
  canMountWebGL = true,
  onWebglActiveChange,
}) => {
  const { isFull, isSafeMode, hasWebGL } = useMotionMode();
  const viewport = useViewportWatch();
  const hostRef = useRef<HTMLDivElement>(null);
  const [inViewRange, setInViewRange] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tabHidden, setTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  const qualityTier = detectQualityTier({
    ...readQualityProbeInput(),
    viewportWidth: viewport.width,
  });

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Only mount the footer R3F canvas when footer enters within 1 viewport (~200px) and dispose on exit
  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        setInViewRange(visible);
        if (!visible) setCanvasReady(false);
      },
      { rootMargin: '200px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const shouldMountWebGL =
    canMountWebGL &&
    isFull &&
    !isSafeMode &&
    hasWebGL &&
    qualityTier !== 'low' &&
    inViewRange &&
    !failed;

  useEffect(() => {
    onWebglActiveChange?.(shouldMountWebGL);
    return () => {
      onWebglActiveChange?.(false);
    };
  }, [shouldMountWebGL, onWebglActiveChange]);

  const handleReady = useCallback(() => setCanvasReady(true), []);
  const handleLost = useCallback(() => {
    setFailed(true);
    setCanvasReady(false);
  }, []);

  return (
    <div
      ref={hostRef}
      style={{ width: 'clamp(8rem, 17vw, 15.5rem)' }}
      className="relative max-w-full aspect-square rounded-[1.75rem] border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex items-center justify-center shadow-[0_24px_56px_-22px_rgba(10,99,255,0.4)]"
    >
      {/* Fallback image with subtle CSS shine (visible in lite, reduced, no WebGL, or while canvas loads) */}
      <div
        data-testid="footer-logo-fallback"
        className={`relative w-full h-full flex items-center justify-center p-4 transition-opacity duration-500 ${
          isFull ? 'jf-shine' : ''
        }`}
        style={{ opacity: shouldMountWebGL && canvasReady ? 0 : 1 }}
      >
        <img
          src="/brand/logo-square.svg"
          alt={alt}
          className="w-full h-full object-contain rounded-[1.25rem]"
          referrerPolicy="no-referrer"
        />
      </div>

      {shouldMountWebGL && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{ opacity: canvasReady ? 1 : 0 }}
        >
          <FooterCanvasErrorBoundary onError={handleLost}>
            <Suspense fallback={null}>
              <LazyFooterLogoCanvasImpl
                paused={tabHidden || !inViewRange}
                label={alt}
                onReady={handleReady}
                onLost={handleLost}
              />
            </Suspense>
          </FooterCanvasErrorBoundary>
        </div>
      )}
    </div>
  );
};
