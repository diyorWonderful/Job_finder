import React, { useEffect, useId, useRef, useState } from 'react';
import { useMotionMode } from '../motion/MotionProvider';
import { subscribeViewportWatch } from '../utils/viewportWatch';
import { ErrorBoundary } from './ErrorBoundary';

interface LiquidGlassProps {
  children: React.ReactNode;
  className?: string;
  radius?: number;
  enableNativeLens?: boolean;
  tinted?: boolean;
  visible?: boolean;
  zIndex?: number;
  as?: 'div' | 'header' | 'section' | 'li';
}

const MAX_NATIVE_GLASS_INSTANCES = 3;
const activeGlassIds = new Set<string>();

/**
 * Shared glass surface integrating `liquid-glass-js` in `full` desktop mode (<= 3 active instances)
 * with seamless CSS backdrop-filter fallback for mobile, touch, lite, reduced, safe, or fallback states.
 */
const LiquidGlassInner: React.FC<LiquidGlassProps> = ({
  children,
  className = '',
  radius = 28,
  enableNativeLens = false,
  tinted = false,
  visible = true,
  zIndex = 48,
  as: Tag = 'div',
}) => {
  const uid = useId();
  const hostRef = useRef<HTMLElement | null>(null);
  const { isFull, isSafeMode, isTouch, isMobileViewport } = useMotionMode();
  const [nativeActive, setNativeActive] = useState(false);

  const canTryNative =
    enableNativeLens && isFull && !isSafeMode && !isTouch && !isMobileViewport && visible;

  useEffect(() => {
    const el = hostRef.current;
    if (!canTryNative || !el) {
      setNativeActive(false);
      return;
    }

    if (!activeGlassIds.has(uid) && activeGlassIds.size >= MAX_NATIVE_GLASS_INSTANCES) {
      setNativeActive(false);
      return;
    }

    let cancelled = false;
    let instance: {
      set: (p: Record<string, unknown>) => void;
      moveTo: (x: number, y: number) => void;
      refresh: () => void;
      destroy: () => void;
      glassEl?: HTMLElement;
      lensEl?: HTMLElement;
    } | null = null;
    let resizeObs: ResizeObserver | null = null;
    let unsubViewport: (() => void) | null = null;

    const syncBounds = () => {
      if (!instance || !hostRef.current) return;
      const rect = hostRef.current.getBoundingClientRect();
      if (rect.width < 12 || rect.height < 12) return;
      instance.set({
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        radius: Math.min(radius, Math.round(rect.height / 2)),
      });
      instance.moveTo(rect.left, rect.top);
    };

    const init = async () => {
      try {
        const mod = await import('liquid-glass-js');
        if (cancelled || !hostRef.current) return;

        // Point clone source at non-interactive CSS background node so UI element IDs & buttons are never duplicated or blocked
        const bgTarget =
          (document.querySelector('[data-testid="background-css-fallback"]') as HTMLElement | null) ||
          null;

        const rect = hostRef.current.getBoundingClientRect();
        const w = Math.max(48, Math.round(rect.width));
        const h = Math.max(36, Math.round(rect.height));

        const GlassCtor = mod.default || mod.LiquidGlass;
        const created = new GlassCtor({
          background: bgTarget,
          draggable: false,
          zIndex,
          x: rect.left,
          y: rect.top,
          width: w,
          height: h,
          radius: Math.min(radius, Math.round(h / 2)),
          scale: 22,
          depth: 18,
          curvature: 2.4,
          chroma: 0.08,
          blur: 8,
          glow: 0.14,
          edge: 0.55,
          tint: 0,
        }) as typeof instance;

        if (cancelled) {
          created?.destroy();
          return;
        }

        // Ensure refractive overlay never intercepts pointer/keyboard clicks on wrapped controls
        if (created?.glassEl) {
          created.glassEl.style.pointerEvents = 'none';
          created.glassEl.style.boxShadow = 'none';
          created.glassEl.setAttribute('aria-hidden', 'true');
        }
        if (created?.lensEl) {
          created.lensEl.style.pointerEvents = 'none';
          created.lensEl.setAttribute('aria-hidden', 'true');
        }

        instance = created;
        activeGlassIds.add(uid);
        setNativeActive(true);

        if (typeof ResizeObserver !== 'undefined') {
          resizeObs = new ResizeObserver(() => syncBounds());
          resizeObs.observe(hostRef.current);
        }

        unsubViewport = subscribeViewportWatch(() => {
          syncBounds();
          instance?.refresh();
        });
      } catch {
        if (!cancelled) {
          setNativeActive(false);
        }
      }
    };

    init();

    return () => {
      cancelled = true;
      resizeObs?.disconnect();
      unsubViewport?.();
      activeGlassIds.delete(uid);
      if (instance) {
        instance.destroy();
        instance = null;
      }
      setNativeActive(false);
    };
  }, [canTryNative, uid, radius, zIndex]);

  const surfaceClass = tinted ? 'liquid-glass-tinted' : 'liquid-glass-surface';

  return (
    <Tag
      ref={hostRef as React.RefObject<never>}
      data-liquid-glass={nativeActive ? 'native+css' : 'css'}
      style={{ borderRadius: `${radius}px` }}
      className={`${surfaceClass} relative ${className}`}
    >
      {children}
    </Tag>
  );
};

export const LiquidGlass: React.FC<LiquidGlassProps> = (props) => {
  const { children, className = '', radius = 28, tinted = false, as: Tag = 'div' } = props;
  const surfaceClass = tinted ? 'liquid-glass-tinted' : 'liquid-glass-surface';
  return (
    <ErrorBoundary
      fallback={
        <Tag
          data-liquid-glass="css-fallback"
          style={{ borderRadius: `${radius}px` }}
          className={`${surfaceClass} relative ${className}`}
        >
          {children}
        </Tag>
      }
    >
      <LiquidGlassInner {...props} />
    </ErrorBoundary>
  );
};
