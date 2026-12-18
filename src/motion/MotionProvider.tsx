import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { MotionMode } from '../config';
import { detectWebGL } from '../utils/webgl';

interface MotionContextValue {
  mode: MotionMode;
  manualLite: boolean;
  setManualLite: (value: boolean) => void;
  toggleLite: () => void;
  isReduced: boolean;
  isLite: boolean;
  isFull: boolean;
  isSafeMode: boolean;
  hasWebGL: boolean;
  isSoftwareGl: boolean;
  isTouch: boolean;
  isMobileViewport: boolean;
  fpsDropped: boolean;
  triggerAutoLiteFallback: () => void;
  restoreFromFpsLite: () => void;
  dismissFpsNotice: () => void;
  showFpsNotice: boolean;
}

const MotionContext = createContext<MotionContextValue | null>(null);
const LITE_STORAGE_KEY = 'jobfinder_lite_mode';

function detectHardwareConstrained(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const saveData = Boolean(conn?.saveData);
  return cores <= 2 || memory <= 2 || saveData;
}

function getQueryMotionOverride(): MotionMode | null {
  if (typeof window === 'undefined') return null;
  const val = new URLSearchParams(window.location.search).get('motion');
  if (val === 'full' || val === 'lite' || val === 'reduced') return val;
  return null;
}

function detectSafeMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('safe') === '1';
}

export const MotionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [manualLite, setManualLiteState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(LITE_STORAGE_KEY) === 'true';
  });

  const [isSafeMode] = useState<boolean>(() => detectSafeMode());
  const [queryOverride] = useState<MotionMode | null>(() => getQueryMotionOverride());
  const [hardwareConstrained] = useState<boolean>(() => detectHardwareConstrained());
  const [fpsDropped, setFpsDropped] = useState<boolean>(false);
  const [fpsBypassed, setFpsBypassed] = useState<boolean>(false);
  const [fpsNoticeDismissed, setFpsNoticeDismissed] = useState<boolean>(false);
  const [webglCaps] = useState(() =>
    isSafeMode ? { supported: false, softwareRenderer: false } : detectWebGL()
  );

  const [isTouch, setIsTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(hover: none), (pointer: coarse)').matches;
  });
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onReduced = () => setPrefersReduced(mqReduced.matches);
    mqReduced.addEventListener('change', onReduced);

    const mqTouch = window.matchMedia('(hover: none), (pointer: coarse)');
    const onTouch = () => setIsTouch(mqTouch.matches);
    mqTouch.addEventListener('change', onTouch);

    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      mqReduced.removeEventListener('change', onReduced);
      mqTouch.removeEventListener('change', onTouch);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Measure sustained active visible rendering after initial entrance/shader compile; if < 24 FPS, switch to lite cleanly
  useEffect(() => {
    if (
      isSafeMode ||
      prefersReduced ||
      manualLite ||
      hardwareConstrained ||
      queryOverride ||
      fpsBypassed ||
      fpsDropped
    ) {
      return;
    }

    let frames = 0;
    let rafId = 0;
    let elapsedActive = 0;
    let lastTs = 0;
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      if (document.hidden) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      if (lastTs > 0) {
        const dt = Math.min(250, now - lastTs);
        elapsedActive += dt;
        frames += 1;
      }
      lastTs = now;

      if (elapsedActive >= 3000) {
        const fps = (frames * 1000) / Math.max(1, elapsedActive);
        if (fps < 24) {
          setFpsDropped(true);
        }
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const delayTimer = window.setTimeout(() => {
      if (active) {
        rafId = window.requestAnimationFrame(tick);
      }
    }, 2200);

    return () => {
      active = false;
      window.clearTimeout(delayTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [isSafeMode, prefersReduced, manualLite, hardwareConstrained, queryOverride, fpsBypassed, fpsDropped]);

  const setManualLite = (val: boolean) => {
    setManualLiteState(val);
    if (!val) {
      setFpsDropped(false);
      setFpsBypassed(true);
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LITE_STORAGE_KEY, String(val));
    }
  };

  const triggerAutoLiteFallback = () => {
    setFpsNoticeDismissed(false);
    setFpsDropped(true);
  };

  const restoreFromFpsLite = () => {
    setFpsDropped(false);
    setFpsBypassed(true);
    setFpsNoticeDismissed(true);
    setManualLiteState(false);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LITE_STORAGE_KEY, 'false');
    }
  };

  const dismissFpsNotice = () => {
    setFpsNoticeDismissed(true);
  };

  const mode: MotionMode = useMemo(() => {
    if (prefersReduced) return 'reduced';
    if (isSafeMode) return 'lite';
    if (queryOverride) return queryOverride;
    if (manualLite || hardwareConstrained || fpsDropped) return 'lite';
    return 'full';
  }, [prefersReduced, isSafeMode, queryOverride, manualLite, hardwareConstrained, fpsDropped]);

  useEffect(() => {
    document.documentElement.setAttribute('data-motion', mode);
    if (isSafeMode) {
      document.documentElement.setAttribute('data-safe', 'true');
    } else {
      document.documentElement.removeAttribute('data-safe');
    }
  }, [mode, isSafeMode]);

  const value = useMemo<MotionContextValue>(
    () => ({
      mode,
      manualLite: manualLite || mode === 'lite',
      setManualLite,
      toggleLite: () => setManualLite(!manualLite),
      isReduced: mode === 'reduced',
      isLite: mode === 'lite',
      isFull: mode === 'full',
      isSafeMode,
      hasWebGL: webglCaps.supported && !isSafeMode,
      isSoftwareGl: webglCaps.softwareRenderer,
      isTouch,
      isMobileViewport,
      fpsDropped,
      triggerAutoLiteFallback,
      restoreFromFpsLite,
      dismissFpsNotice,
      showFpsNotice:
        fpsDropped && !fpsNoticeDismissed && mode === 'lite' && !queryOverride && !isSafeMode,
    }),
    [
      mode,
      manualLite,
      isSafeMode,
      webglCaps.supported,
      webglCaps.softwareRenderer,
      isTouch,
      isMobileViewport,
      fpsDropped,
      fpsNoticeDismissed,
      queryOverride,
    ]
  );

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
};

export function useMotionMode() {
  const ctx = useContext(MotionContext);
  if (!ctx) {
    throw new Error('useMotionMode must be used within MotionProvider');
  }
  return ctx;
}
