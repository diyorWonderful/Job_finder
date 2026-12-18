import React, { Component, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useMotionMode } from '../motion/MotionProvider';
import { useTheme } from '../utils/theme';
import {
  getPaletteForSection,
  SECTION_TO_PALETTE,
  type PalettePreset,
} from './palettes';

const LazyBackgroundGradientImpl = React.lazy(() => import('./BackgroundGradientImpl'));

interface ErrorBoundaryState {
  hasError: boolean;
}

class ShaderErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export interface BackgroundGradientProps {
  active: boolean;
}

export const BackgroundGradient: React.FC<BackgroundGradientProps> = ({ active }) => {
  const { isFull, isSafeMode, hasWebGL, isSoftwareGl } = useMotionMode();
  const { theme } = useTheme();
  const [activeSectionId, setActiveSectionId] = useState<string>('hero');
  const [shaderReady, setShaderReady] = useState(false);
  const [shaderFailed, setShaderFailed] = useState(false);
  const [tabHidden, setTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  // Track visibility state so shader animation pauses cleanly in background tabs
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Observe visible sections across the showcase page for smooth palette transitions
  useEffect(() => {
    if (!active) {
      setActiveSectionId('safety');
      return;
    }

    const ids = Object.keys(SECTION_TO_PALETTE);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const ratios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });

        let bestId = '';
        let bestRatio = 0;
        for (const [id, ratio] of ratios.entries()) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveSectionId(bestId);
        }
      },
      {
        rootMargin: '-34% 0px -34% 0px',
        threshold: [0, 0.15, 0.4, 0.7],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [active]);

  const targetPalette: PalettePreset = useMemo(() => {
    if (!active) {
      return getPaletteForSection('safety', theme);
    }
    return getPaletteForSection(activeSectionId, theme);
  }, [active, activeSectionId, theme]);

  // Publish live section tint CSS variables for Header liquid glass sync
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--section-tint', targetPalette.tintCss);
    root.setProperty('--section-tint-border', targetPalette.tintBorderCss);
    root.setProperty('--section-tint-glow', targetPalette.tintGlowCss);
  }, [targetPalette]);

  const shouldMountWebGL =
    active && isFull && !isSafeMode && hasWebGL && !isSoftwareGl && !shaderFailed;
  const shouldPauseShader = tabHidden || targetPalette.calmStatic;

  useEffect(() => {
    if (!shouldMountWebGL) {
      setShaderReady(false);
    }
  }, [shouldMountWebGL]);

  const handleReady = useCallback(() => {
    setShaderReady(true);
  }, []);

  const handleFailure = useCallback(() => {
    setShaderFailed(true);
    setShaderReady(false);
  }, []);

  const showLiveCanvas = shouldMountWebGL && shaderReady && !targetPalette.calmStatic;

  return (
    <div
      aria-hidden="true"
      data-testid="background-gradient-root"
      data-section-palette={targetPalette.key}
      data-webgl-active={showLiveCanvas ? 'true' : 'false'}
      style={{ zIndex: -2 }}
      className="fixed inset-0 pointer-events-none overflow-hidden"
    >
      {/* CSS Fallback Layer (immediately visible on initial paint, lite, reduced, calm routes & #safety) */}
      <div
        data-testid="background-css-fallback"
        className="absolute inset-0 transition-[opacity,background] duration-700 ease-out"
        style={{ background: targetPalette.cssBackground }}
      />

      {/* Lazy-loaded Live ShaderGradient WebGL Layer (full mode only, 600ms crossfade) */}
      {shouldMountWebGL && (
        <div
          data-testid="background-webgl-layer"
          className="absolute inset-0 transition-opacity duration-[600ms] ease-out"
          style={{ opacity: showLiveCanvas ? 1 : 0 }}
        >
          <ShaderErrorBoundary onError={handleFailure}>
            <Suspense fallback={null}>
              <LazyBackgroundGradientImpl
                targetPalette={targetPalette}
                paused={shouldPauseShader}
                onReady={handleReady}
                onContextLost={handleFailure}
              />
            </Suspense>
          </ShaderErrorBoundary>
        </div>
      )}
    </div>
  );
};
